// client/src/pages/SurveysPage.jsx

import { useLocation } from "react-router-dom";
import { SurveysList } from "../components/SurveysList";

export default function SurveysPage() {
  const location = useLocation();

  const successMessage = location.state?.successMessage;

  return (
    <>
      {successMessage && (
        <div
          style={{
            background: "#dcfce7",
            color: "#166534",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "16px",
            border: "1px solid #86efac",
          }}
        >
          {successMessage}
        </div>
      )}

      <SurveysList />
    </>
  );
}