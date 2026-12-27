// El dashboard guarda la elección de idioma del equipo en «lng».
if (typeof window !== "undefined") {
  try {
    if (!localStorage.getItem("lng")) localStorage.setItem("lng", "es")
  } catch {
    // La guía también permite elegir español en sesiones sin almacenamiento.
  }
}

export default {}
