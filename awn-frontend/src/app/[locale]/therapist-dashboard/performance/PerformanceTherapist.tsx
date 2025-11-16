"use client";
import * as React from "react";
import { useState, useMemo } from "react";
import type { Locale } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { BorderBeam } from "@/components/ui/border-beam";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Star, Calendar, User, DollarSign, TrendingUp, Clock } from "lucide-react";
import { useRouter } from "next/navigation";

type TimeRange = "7d" | "30d" | "90d" | "all";

const TIME_RANGE_OPTIONS: { value: TimeRange; ar: string; en: string }[] = [
    { value: "7d", ar: "آخر 7 أيام", en: "Last 7 Days" },
    { value: "30d", ar: "آخر 30 يومًا", en: "Last 30 Days" },
    { value: "90d", ar: "آخر 3 أشهر", en: "Last 3 Months" },
    { value: "all", ar: "الكل (إجمالي سنة واحدة)", en: "All Time (1 Year Total)" },
];

const MONTHS: { ar: string, en: string }[] = [
    { ar: "أغسطس", en: "Aug" },
    { ar: "سبتمبر", en: "Sep" },
    { ar: "أكتوبر", en: "Oct" },
];

const QUARTERS: { ar: string, en: string }[] = [
    { ar: "الربع الأول", en: "Q1" },
    { ar: "الربع الثاني", en: "Q2" },
    { ar: "الربع الثالث", en: "Q3" },
    { ar: "الربع الرابع", en: "Q4" },
];

// لا توجد بيانات وهمية للأداء؛ سيجلب من الباك لاحقًا
const calculateStats = (_range: TimeRange, _ar: boolean) => [] as Array<{ key: string; title: string; value: any; icon: React.ReactNode }>;

const generateChartData = (_range: TimeRange, _ar: boolean) => [] as Array<Record<string, any>>;

const REVIEWS: Array<any> = [];

export default function PerformanceTherapist({ locale }: { locale: Locale }) {
    const ar = locale === "ar";
    const router = useRouter();
    const [timeRange, setTimeRange] = useState<TimeRange>("30d"); 

    const dateFormatter = useMemo(() => {
        const localeString = ar ? 'ar-SA' : 'en-US';
        return new Intl.DateTimeFormat(localeString, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            calendar: 'gregory', 
        });
    }, [ar]);

    const stats = useMemo(() => calculateStats(timeRange, ar), [timeRange, ar]);
    const chartData = useMemo(() => generateChartData(timeRange, ar), [timeRange, ar]);
    
    const chartDataKey = chartData[0] ? Object.keys(chartData[0]).find(key => key !== 'sessions') : 'week';

    const currentRatingStat = stats.find(s => s.key === 'rating');
    const currentRating = currentRatingStat ? parseFloat(String(currentRatingStat.value).replace('  ', '')) : 0;
    const satisfactionPercentage = Math.round((currentRating / 5) * 100);
    const dashOffset = 282 * (1 - satisfactionPercentage / 100);
    const satisfactionColor = satisfactionPercentage >= 90 ? "#22c55e" : (satisfactionPercentage >= 80 ? "#f97316" : "#ef4444");

    const openDetail = (key: string) => {
        // تم إيقاف التنقل إلى صفحات التفاصيل لمنع رسالة "Page Not Found"
        // router.push(`/${locale}/therapist-dashboard/performance/${key}`);
        console.log(`Navigation to /${key} is temporarily disabled.`);
        // يمكن وضع منطق آخر هنا، مثل إظهار رسالة للمستخدم
    };

    return (
        <div
            dir={ar ? "rtl" : "ltr"}
            className={`mx-auto w-full max-w-7xl px-0 py-0 ${ar ? "text-right" : "text-left"}`}
        >
            <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">
                        {ar ? "متابعة الأداء" : "Performance Overview"}
                    </h1>
                    <p className="text-gray-600 mt-1">
                        {ar ? "استعرض أداءك، تقييماتك، ودخلك الإجمالي" : "Track your performance, ratings, and earnings"}
                    </p>
                </div>
                
                <div className="mt-4 md:mt-0 flex items-center gap-2 min-w-[180px]">
                    <Clock className="h-5 w-5 text-gray-500" />
                    <select
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value as TimeRange)}
                        className="border rounded-lg px-4 py-2 text-sm bg-white shadow-sm hover:border-blue-500 transition cursor-pointer font-medium text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
                    >
                        {TIME_RANGE_OPTIONS.map(option => (
                            <option key={option.value} value={option.value}>
                                {ar ? option.ar : option.en}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        
            <hr className="mb-8 border-gray-200" />

            <Card className="p-8 text-center border border-dashed">
              <p className="text-gray-600">{ar ? "لا توجد بيانات أداء حالياً. سيتم عرضها عند توفرها." : "No performance data yet."}</p>
            </Card>

            <hr className="mb-8 border-gray-200" />

            {/* لا نعرض مخططات أو مؤشرات وهمية */}

            <hr className="mb-8 border-gray-200" />

            {/* لا نعرض جدول تقييمات وهمية */}
        </div>
    );
}