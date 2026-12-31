import("./main.js")
  .then(({ start }) => start())
  .catch(() => {
    for (const id of ["sky", "composicion", "controles"]) {
      document.getElementById(id).hidden = true;
    }
    document.getElementById("postalRespaldo").hidden = false;
  });
