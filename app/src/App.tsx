import { useEffect } from "react"
import { Navigate, Route, Routes, useNavigate } from "react-router-dom"

import { AppSidebarLayout } from "@/layout/app-sidebar-layout.tsx"
import { AuthLayout } from "@/layout/auth-layout.tsx"
import { PhoneHome } from "@/features/dashboard/components/PhoneHome.tsx"
import { useIsMobile } from "@/hooks/use-mobile.ts"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { getDefaultRouteForRole, type UserRole } from "@/hooks/useSidebar.ts"
import { CategoryPage } from "@/features/categories/pages/CategoryPage.tsx"
import { ProductPage } from "@/features/products/pages/ProductPage.tsx"
import { StorePage } from "@/features/stores/pages/StorePage.tsx"
import { StoreDetailPage } from "@/features/stores/pages/StoreDetailPage.tsx"
import { SalesPage } from "@/features/sales/pages/SalesPage.tsx"
import { EInvoicesPage } from "@/features/einvoices/pages/EInvoicesPage.tsx"
import { GoodInPage } from "@/features/good-ins/pages/GoodInPage.tsx"
import { StockoutPage } from "@/features/stockouts/pages/StockoutPage.tsx"
import { MyStorePage } from "@/features/my-store/pages/MyStorePage.tsx"
import { EmployeesPage } from "@/features/hr/pages/EmployeesPage.tsx"
import { EmployeePage } from "@/features/hr/pages/EmployeePage.tsx"
import { DepartmentsPage } from "@/features/hr/pages/DepartmentsPage.tsx"
import { AttendancePage } from "@/features/attendance/pages/AttendancePage.tsx"
import { PayrollRunsPage } from "@/features/payroll/pages/PayrollRunsPage.tsx"
import { PayrollRunPage } from "@/features/payroll/pages/PayrollRunPage.tsx"
import { AdvancesPage } from "@/features/payroll/pages/AdvancesPage.tsx"
import { PayrollSettingsPage } from "@/features/payroll/pages/PayrollSettingsPage.tsx"
import { FinanceOverviewPage } from "@/features/finance/pages/FinanceOverviewPage.tsx"
import { FinanceEntriesPage } from "@/features/finance/pages/FinanceEntriesPage.tsx"
import { ConcessionPage } from "@/features/finance/pages/ConcessionPage.tsx"
import { FinancialReportPage } from "@/features/business-reports/pages/FinancialReportPage.tsx"
import { MoneyReportPage } from "@/features/business-reports/pages/MoneyReportPage.tsx"
import { EmployeeReportPage } from "@/features/business-reports/pages/EmployeeReportPage.tsx"
import { PayrollReportPage } from "@/features/business-reports/pages/PayrollReportPage.tsx"
import { AppRouter } from "@/layout/app-router.tsx"
import { ErpHome } from "@/pages/ErpHome.tsx"
import { Home } from "@/pages/Home.tsx"
import { LoginPage } from "@/pages/login.tsx"
import { NotFound } from "@/pages/NotFound.tsx"
import { AccountsPage } from "@/features/accounts/pages/AccountsPage.tsx"
import { ReportsPage } from "@/features/reports/pages/ReportsPage.tsx"
import { OwnerPage } from "@/features/platform/pages/OwnerPage.tsx"

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useAuthSession()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isPending && !session) {
      navigate("/login", { replace: true })
    }
  }, [isPending, session, navigate])

  if (isPending) {
    return (
      <div className="flex h-svh items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return session ? <>{children}</> : null
}

function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useAuthSession()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isPending && session) {
      const defaultRoute = getDefaultRouteForRole(session.role)
      navigate(defaultRoute, { replace: true })
    }
  }, [isPending, session, navigate])

  if (isPending) {
    return (
      <div className="flex h-svh items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return !session ? <>{children}</> : null
}

function RequireRole({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles: UserRole[]
}) {
  const { data: session } = useAuthSession()
  const navigate = useNavigate()
  const role = (session?.role as UserRole) || "stock"

  useEffect(() => {
    if (session && !allowedRoles.includes(role)) {
      const defaultRoute = getDefaultRouteForRole(role)
      navigate(defaultRoute, { replace: true })
    }
  }, [session, role, allowedRoles, navigate])

  if (!session || !allowedRoles.includes(role)) {
    return null
  }

  return <>{children}</>
}

function RoleRedirect() {
  const { data: session } = useAuthSession()
  const defaultRoute = getDefaultRouteForRole(session?.role || "stock")
  return <Navigate to={defaultRoute} replace />
}

/** An admin's phone opens on today's sales; the modules are under "More" */
function StartPage() {
  const { data: session } = useAuthSession()
  const isMobile = useIsMobile()
  return isMobile && session?.role === "admin" ? <PhoneHome /> : <ErpHome />
}

const HR: UserRole[] = ["admin", "hr"]
const FINANCE: UserRole[] = ["admin", "finance"]
const PAYROLL: UserRole[] = ["admin", "hr", "finance"]

const ERP_ROUTES = [
  { path: "/", roles: PAYROLL, page: <StartPage /> },
  { path: "/hr/employees", roles: HR, page: <EmployeesPage /> },
  { path: "/hr/employees/:id", roles: HR, page: <EmployeePage /> },
  { path: "/hr/departments", roles: HR, page: <DepartmentsPage /> },
  { path: "/attendance", roles: HR, page: <AttendancePage /> },
  { path: "/payroll/runs", roles: PAYROLL, page: <PayrollRunsPage /> },
  { path: "/payroll/runs/:id", roles: PAYROLL, page: <PayrollRunPage /> },
  { path: "/payroll/advances", roles: PAYROLL, page: <AdvancesPage /> },
  { path: "/payroll/settings", roles: FINANCE, page: <PayrollSettingsPage /> },
  { path: "/finance/overview", roles: FINANCE, page: <FinanceOverviewPage /> },
  { path: "/finance/entries", roles: FINANCE, page: <FinanceEntriesPage /> },
  { path: "/finance/concession", roles: FINANCE, page: <ConcessionPage /> },
  { path: "/business-reports/sales", roles: FINANCE, page: <ReportsPage /> },
  {
    path: "/business-reports/financial",
    roles: FINANCE,
    page: <FinancialReportPage />,
  },
  {
    path: "/business-reports/income",
    roles: FINANCE,
    page: <MoneyReportPage key="income" kind="income" />,
  },
  {
    path: "/business-reports/expenses",
    roles: FINANCE,
    page: <MoneyReportPage key="expense" kind="expense" />,
  },
  {
    path: "/business-reports/employees",
    roles: FINANCE,
    page: <EmployeeReportPage />,
  },
  {
    path: "/business-reports/payroll",
    roles: FINANCE,
    page: <PayrollReportPage />,
  },
]

export function App() {
  return (
    <AppRouter>
      <Routes>
        {/* platform owner, separate from company accounts */}
        <Route path="/owner" element={<OwnerPage />} />
        <Route element={<AuthLayout />}>
          <Route
            path="/login"
            element={
              <RedirectIfAuthed>
                <LoginPage />
              </RedirectIfAuthed>
            }
          />
        </Route>
        <Route
          element={
            <RequireAuth>
              <AppSidebarLayout />
            </RequireAuth>
          }
        >
          {ERP_ROUTES.map(({ path, roles, page }) => (
            <Route
              key={path}
              path={path}
              element={<RequireRole allowedRoles={roles}>{page}</RequireRole>}
            />
          ))}

          {/* admin */}
          <Route
            path="/dashboard"
            element={
              <RequireRole allowedRoles={["admin"]}>
                <Home />
              </RequireRole>
            }
          />
          <Route
            path="/accounts"
            element={
              <RequireRole allowedRoles={["admin"]}>
                <AccountsPage />
              </RequireRole>
            }
          />

          {/* sales */}
          <Route
            path="/my-store"
            element={
              <RequireRole allowedRoles={["sales"]}>
                <MyStorePage />
              </RequireRole>
            }
          />
          <Route
            path="/sales"
            element={
              <RequireRole allowedRoles={["admin", "sales"]}>
                <SalesPage />
              </RequireRole>
            }
          />
          <Route
            path="/tax-invoices"
            element={
              <RequireRole allowedRoles={["admin", "sales"]}>
                <EInvoicesPage />
              </RequireRole>
            }
          />
          <Route
            path="/good-ins"
            element={
              <RequireRole allowedRoles={["admin", "sales"]}>
                <GoodInPage />
              </RequireRole>
            }
          />

          {/* admin + stock */}
          <Route
            path="/category"
            element={
              <RequireRole allowedRoles={["admin", "stock"]}>
                <CategoryPage />
              </RequireRole>
            }
          />
          <Route
            path="/products"
            element={
              <RequireRole allowedRoles={["admin", "stock"]}>
                <ProductPage />
              </RequireRole>
            }
          />
          <Route
            path="/stores"
            element={
              <RequireRole allowedRoles={["admin"]}>
                <StorePage />
              </RequireRole>
            }
          />
          <Route
            path="/stores/:id"
            element={
              <RequireRole allowedRoles={["admin"]}>
                <StoreDetailPage />
              </RequireRole>
            }
          />
          <Route
            path="/stockouts"
            element={
              <RequireRole allowedRoles={["admin", "stock"]}>
                <StockoutPage />
              </RequireRole>
            }
          />
          <Route
            path="/reports"
            element={
              <RequireRole allowedRoles={["admin", "sales"]}>
                <ReportsPage />
              </RequireRole>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<RoleRedirect />} />
      </Routes>
    </AppRouter>
  )
}

export default App
