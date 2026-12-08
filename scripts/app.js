import { createProject, listProjects } from "./db.js";

const projectSelect = document.querySelector("#project-filter");
const addProjectButton = document.querySelector("#add-project");

async function refreshProjects() {
  const projects = await listProjects();
  projectSelect.replaceChildren();

  if (projects.length === 0) {
    projectSelect.add(new Option("Sin proyecto", ""));
    return;
  }

  projectSelect.add(new Option("Seleccionar proyecto", ""));
  for (const project of projects) {
    projectSelect.add(new Option(project.name, project.id));
  }

  const savedProjectId = localStorage.getItem("GeoSwissKnife.projectId");
  if (savedProjectId && projects.some((project) => project.id === savedProjectId)) {
    projectSelect.value = savedProjectId;
  }
}

addProjectButton.addEventListener("click", async () => {
  const name = window.prompt("Nombre del proyecto:");
  const trimmedName = name?.trim();

  if (!trimmedName) {
    return;
  }

  try {
    const project = await createProject(trimmedName);
    localStorage.setItem("GeoSwissKnife.projectId", project.id);
    await refreshProjects();
  } catch (error) {
    window.alert(error instanceof Error ? error.message : "No se pudo crear el proyecto.");
  }
});

projectSelect.addEventListener("change", () => {
  if (projectSelect.value) {
    localStorage.setItem("GeoSwissKnife.projectId", projectSelect.value);
  } else {
    localStorage.removeItem("GeoSwissKnife.projectId");
  }
});

refreshProjects().catch((error) => {
  window.alert(error instanceof Error ? error.message : "No se pudo abrir la base de datos.");
});
