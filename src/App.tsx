import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ActivityNotificationProvider } from './contexts/ActivityNotificationContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Firms from './pages/Firms'
import FirmDetail from './pages/FirmDetail'
import Contacts from './pages/Contacts'
import Lists from './pages/Lists'
import Activity from './pages/Activity'
import Account from './pages/Account'
import Login from './pages/Login'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
	const { user, loading, devBypass } = useAuth()
	if (loading) {
		return (
			<div className="flex h-[100dvh] items-center justify-center surface">
				<div className="w-10 h-10 border-[3px] border-[#e2e7ff] border-t-[#000000] rounded-full animate-spin" />
			</div>
		)
	}
	if (!devBypass && !user) {
		return <Navigate to="/login" replace />
	}
	return <>{children}</>
}

function AppRoutes() {
	return (
		<Routes>
			<Route path="/login" element={<Login />} />
			<Route
				path="/"
				element={
					<ProtectedRoute>
						<Layout />
					</ProtectedRoute>
				}
			>
				<Route index element={<Navigate to="/firms" replace />} />
				<Route path="dashboard" element={<Dashboard />} />
				<Route path="firms" element={<Firms />} />
				<Route path="firms/:id" element={<FirmDetail />} />
				<Route path="contacts" element={<Contacts />} />
				<Route path="lists" element={<Lists />} />
				<Route path="activity" element={<Activity />} />
				<Route path="account" element={<Account />} />
				<Route path="exports" element={<div className="p-6">Exports (Coming Soon)</div>} />
			</Route>
		</Routes>
	)
}

function App() {
	return (
		<Router>
			<AuthProvider>
				<ActivityNotificationProvider>
					<AppRoutes />
				</ActivityNotificationProvider>
			</AuthProvider>
		</Router>
	)
}

export default App
