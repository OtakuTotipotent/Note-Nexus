import { useStats } from "@/hooks/use-stats";
import { Sidebar } from "@/components/Sidebar";
import { PieChart, FileText, Trash2, Star, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Stats() {
  const { data: stats, isLoading } = useStats();

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <Card className="border-border/50 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className={`h-4 w-4 ${color}`} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className="text-2xl font-bold font-display">{value}</div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar className="w-64 hidden md:flex shrink-0" />
      
      <main className="flex-1 flex flex-col min-w-0">
        <header className="px-6 py-6 border-b border-border/50 bg-background/50 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <PieChart className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-display font-bold">Dashboard Stats</h1>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard 
              title="Total Notes" 
              value={stats?.totalNotes || 0} 
              icon={FileText} 
              color="text-primary" 
            />
            <StatCard 
              title="Important" 
              value={stats?.importantNotes || 0} 
              icon={Star} 
              color="text-yellow-500" 
            />
            <StatCard 
              title="In Trash" 
              value={stats?.deletedNotes || 0} 
              icon={Trash2} 
              color="text-destructive" 
            />
            {/* Using a placeholder for "Done" notes if backend doesn't support it yet, assuming 0 */}
            <StatCard 
              title="Completed" 
              value={0} 
              icon={CheckCircle} 
              color="text-green-500" 
            />
          </div>

          <div className="mt-8">
            <h2 className="text-lg font-bold mb-4">Activity Overview</h2>
            <div className="bg-card border border-border/50 rounded-2xl p-8 flex items-center justify-center text-muted-foreground">
              Charts visualization would go here (using recharts)
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
