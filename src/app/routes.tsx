import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./shell/AppShell";
import { HomePage } from "../features/home/HomePage";
import { TodayPage } from "../features/today/TodayPage";
import { ContentPage } from "../features/content/ContentPage";
import { DevelopmentPage } from "../features/development/DevelopmentPage";
import { ConsultingPage } from "../features/consulting/ConsultingPage";
import { FitnessPage } from "../features/fitness/FitnessPage";
import { DietPage } from "../features/diet/DietPage";
import { GamesPage } from "../features/games/GamesPage";
import { ReadingPage } from "../features/reading/ReadingPage";
import { DataPage } from "../features/data/DataPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="today" element={<TodayPage />} />
        <Route path="content" element={<ContentPage />} />
        <Route path="development" element={<DevelopmentPage />} />
        <Route path="consulting" element={<ConsultingPage />} />
        <Route path="fitness" element={<FitnessPage />} />
        <Route path="diet" element={<DietPage />} />
        <Route path="games" element={<GamesPage />} />
        <Route path="reading" element={<ReadingPage />} />
        <Route path="data" element={<DataPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
