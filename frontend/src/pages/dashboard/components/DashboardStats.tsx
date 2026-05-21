import { ArrowRight, Building2, FileText, LucideIcon, User } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { useGetDashboardStats } from "@/modules/dashboard/queries";
import { useNavigate } from "react-router-dom";

interface Stat {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color?: string;
  sub?: string;
  onClick?: () => void;
}


const DashboardStats = () => {
  const navigate = useNavigate();
    const { data: dashboardStats, isPending: isDashboardStatsPending } = useGetDashboardStats();
    const stats: Stat[] = [
      {
        label: "Total Properties",
        value: dashboardStats?.propertyCount ?? 0,
        icon: Building2,
        onClick: () => navigate("/properties"),
      },
      {
        label: "Total Clients",
        value: dashboardStats?.clientCount ?? 0,
        icon: User,
        onClick: () => navigate("/clients"),
      },
      {
        label: "Total Reports",
        value: dashboardStats?.reportsCount ?? 0,
        icon: FileText,
        onClick: () => navigate("/reports"),
      },
    ];

  return (
    <div className="grid grid-cols-3 gap-4">
      {stats.map((stat, i) => (
        <Card key={i} padding="lg" hoverable>
          <div className="flex items-center gap-4">
            <div className="w-full">
              <div className="flex items-center justify-between mb-2">
                <stat.icon className="h-5 w-5 text-primary" />
                {isDashboardStatsPending ? <div className="h-5 w-5 bg-gray-200 rounded-full animate-pulse" /> :
                <span className="text-2xl font-bold text-primary">{stat.value}</span>}
              </div>
                <p className="font-medium text-sm text-primary border-b border-b-ash-200 pb-4">{stat.label}</p>
                {stat.onClick && (
                  <Button variant="ghost" onClick={stat.onClick} className="p-0 text-sm text-ash-400 hover:bg-transparent hover:border-b rounded-none hover:border-b-ash-200 mt-4">
                    View All
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default DashboardStats;