package mx.campo;

import android.app.Activity;
import android.content.*;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.hardware.*;
import android.net.*;
import android.os.*;
import android.webkit.*;
import org.json.*;

public class Main extends Activity implements SensorEventListener {

  WebView page;
  SQLiteDatabase db;
  SensorManager sensors;
  long lastShake;
  boolean armed = true;

  protected void onCreate(Bundle state) {
    super.onCreate(state);
    db = openOrCreateDatabase("campo.db", 0, null);
    db.execSQL(
      "CREATE TABLE IF NOT EXISTS pokemon(id INTEGER PRIMARY KEY,nombre TEXT,imagen TEXT,tipo1 TEXT,tipo2 TEXT,peso REAL,altura REAL,exp INTEGER,consulta INTEGER,favorito INTEGER DEFAULT 0,marca INTEGER,bateria INTEGER)"
    );
    db.execSQL(
      "CREATE TABLE IF NOT EXISTS historial(id INTEGER REFERENCES pokemon(id),fecha INTEGER)"
    );
    sensors = getSystemService(SensorManager.class);
    page = new WebView(this);
    page.setOnApplyWindowInsetsListener((v, i) -> {
      v.setPadding(
        i.getSystemWindowInsetLeft(),
        i.getSystemWindowInsetTop(),
        i.getSystemWindowInsetRight(),
        i.getSystemWindowInsetBottom()
      );
      return i;
    });
    setContentView(page);
    page.getSettings().setJavaScriptEnabled(true);
    page.getSettings().setAllowFileAccess(false);
    page.setWebViewClient(
      new WebViewClient() {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
          android.net.Uri uri = request.getUrl();
          if (!"appassets.androidplatform.net".equals(uri.getHost())) return null;
          String name = uri.getLastPathSegment();
          if ("index.html".equals(name) || "app.js".equals(name) || "names.js".equals(name)) {
            try {
              return new WebResourceResponse(name.endsWith(".js") ? "text/javascript" : "text/html",
                  "UTF-8", getAssets().open(name));
            } catch (java.io.IOException e) {
              android.util.Log.e("Dex", "Recurso local ausente", e);
            }
          }
          return new WebResourceResponse("text/plain", "UTF-8", null);
        }

        public boolean shouldOverrideUrlLoading(
          WebView v,
          WebResourceRequest request
        ) {
          return true;
        }
      }
    );
    page.addJavascriptInterface(new Device(), "Device");
    page.loadUrl("https://appassets.androidplatform.net/index.html");
  }

  public class Device {

    @JavascriptInterface
    public String rows(String mode, int id) throws JSONException {
      String sql = "SELECT * FROM pokemon WHERE id=" + id;
      if (mode.equals("saved")) sql =
        "SELECT id,tipo1,tipo2,favorito FROM pokemon ORDER BY id";
      if (mode.equals("history")) sql =
        "SELECT id,fecha FROM historial ORDER BY rowid DESC LIMIT 100";
      JSONArray result = new JSONArray();
      try (Cursor c = db.rawQuery(sql, null)) {
        while (c.moveToNext()) {
          JSONObject item = new JSONObject();
          for (int i = 0; i < c.getColumnCount(); i++) item.put(
            c.getColumnName(i),
            c.getString(i)
          );
          result.put(item);
        }
      }
      return result.toString();
    }

    @JavascriptInterface
    public boolean save(String data) {
      try {
        JSONObject p = new JSONObject(data);
        db.execSQL(
          "INSERT OR IGNORE INTO pokemon(id,nombre,imagen,tipo1,tipo2,peso,altura,exp,consulta) VALUES(?,?,?,?,?,?,?,?,?)",
          new Object[] {
            p.getInt("id"),
            p.getString("nombre"),
            p.getString("imagen"),
            p.getString("tipo1"),
            p.getString("tipo2"),
            p.getDouble("peso"),
            p.getDouble("altura"),
            p.optInt("exp", -1),
            System.currentTimeMillis(),
          }
        );
        return true;
      } catch (Exception e) {
        return false;
      }
    }

    @JavascriptInterface
    public void visit(int id) {
      long now = System.currentTimeMillis();
      db.beginTransaction();
      try {
        db.execSQL("UPDATE pokemon SET consulta=? WHERE id=?", new Object[] {
          now,
          id,
        });
        db.execSQL(
          "INSERT INTO historial SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM (SELECT * FROM historial ORDER BY rowid DESC LIMIT 1) WHERE id=? AND fecha>?)",
          new Object[] { id, now, id, now - 10000 }
        );
        db.setTransactionSuccessful();
      } finally {
        db.endTransaction();
      }
    }

    @JavascriptInterface
    public void clear() {
      db.delete("historial", null, null);
    }

    @JavascriptInterface
    public void mark(int id, boolean add) {
      int level = getSystemService(BatteryManager.class).getIntProperty(
        BatteryManager.BATTERY_PROPERTY_CAPACITY
      );
      db.execSQL(
        "UPDATE pokemon SET favorito=?,marca=?,bateria=? WHERE id=?",
        new Object[] {
          add ? 1 : 0,
          add ? System.currentTimeMillis() : null,
          add && level >= 0 && level <= 100 ? level : null,
          id,
        }
      );
      Vibrator vib = getSystemService(Vibrator.class);
      if (add && vib.hasVibrator()) vib.vibrate(
        VibrationEffect.createOneShot(90, -1)
      );
    }

    @JavascriptInterface
    public boolean online() {
      return (
        getSystemService(ConnectivityManager.class).getActiveNetwork() != null
      );
    }

    @JavascriptInterface
    public void share(String text) {
      runOnUiThread(() ->
        startActivity(
          Intent.createChooser(
            new Intent(Intent.ACTION_SEND)
              .setType("text/plain")
              .putExtra(Intent.EXTRA_TEXT, text),
            "Compartir ficha"
          )
        )
      );
    }
  }

  protected void onResume() {
    super.onResume();
    Sensor s = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
    if (s != null) sensors.registerListener(
      this,
      s,
      SensorManager.SENSOR_DELAY_GAME
    );
  }

  protected void onPause() {
    sensors.unregisterListener(this);
    super.onPause();
  }

  public void onAccuracyChanged(Sensor s, int value) {}

  public void onSensorChanged(SensorEvent e) {
    float[] a = e.values;
    double force = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
    long now = SystemClock.elapsedRealtime();
    if (force < 13) armed = true;
    if (force > 24 && armed) {
      armed = false;
      if (now - lastShake >= 2000) {
        lastShake = now;
        page.evaluateJavascript("window.randomPick && randomPick()", null);
      }
    }
  }

  public void onBackPressed() {
    page.evaluateJavascript("window.backPage && backPage()", value -> {
      if (!"true".equals(value)) finish();
    });
  }

  protected void onDestroy() {
    page.destroy();
    db.close();
    super.onDestroy();
  }
}
