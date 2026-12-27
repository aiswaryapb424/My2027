import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { GuestRoute, ProtectedRoute } from './routes/ProtectedRoute';
import { LoginPage } from './pages/Login/LoginPage';
import { RegisterPage } from './pages/Register/RegisterPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { VisionBoardPage } from './pages/VisionBoard/VisionBoardPage';
import { TodoPage } from './pages/Todo/TodoPage';
import { HabitTrackerPage } from './pages/HabitTracker/HabitTrackerPage';
import { BudgetExpensesPage } from './pages/BudgetExpenses/BudgetExpensesPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { HelpPage } from './pages/Help/HelpPage';

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/vision-board" element={<VisionBoardPage />} />
        <Route path="/todo" element={<TodoPage />} />
        <Route path="/habits" element={<HabitTrackerPage />} />
        <Route path="/budget-expenses" element={<BudgetExpensesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/help" element={<HelpPage />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
