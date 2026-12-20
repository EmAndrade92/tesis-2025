// client/src/api/surveys.api.js
import apiClient from "./apiClient";

// LISTAR todas las encuestas
export const getAllSurveys = () =>
  apiClient.get("/api/surveys/");

// OBTENER una encuesta
export const getSurvey = (id) =>
  apiClient.get(`/api/surveys/${id}/`);

// CREAR encuesta
export const createSurvey = (survey) =>
  apiClient.post("/api/surveys/", survey);

// ELIMINAR encuesta
export const deleteSurvey = (id) =>
  apiClient.delete(`/api/surveys/${id}/`);

// ACTUALIZAR encuesta
export const updateSurvey = (id, survey) =>
  apiClient.put(`/api/surveys/${id}/`, survey);