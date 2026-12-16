function database(operation, ...args) {
  const request = new XMLHttpRequest();
  request.open("POST", "/db", false);
  request.setRequestHeader("Content-Type", "application/json");
  request.send(JSON.stringify([operation, ...args]));
  if (request.status !== 200) throw Error("Error de SQLite local");
  return request.responseText;
}

window.Device = {
  rows: (mode, id) => database("rows", mode, id),
  save: (data) => JSON.parse(database("save", data)),
  visit: (id) => database("visit", id),
  mark: (id, add) => database("mark", id, add),
  clear: () => database("clear"),
  online: () => navigator.onLine,
  share: (text) => window.prompt("Copia la ficha para compartirla", text),
};
