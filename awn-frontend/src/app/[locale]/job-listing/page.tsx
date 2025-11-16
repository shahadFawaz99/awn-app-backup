"use client";

import { use, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { MapPin, Clock, Users, Share2, CheckCircle } from "lucide-react";
import Link from "next/link";
import JobApplicationForm from "@/components/job-application-form";
import { Button } from "@/components/ui/button";

export default function Page({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const resolvedParams = use(params);
  const { locale } = resolvedParams;

  const isArabic = locale === "ar";

  const [showApplication, setShowApplication] = useState(false);

  const content = isArabic
    ? {
        jobTitle: "أخصائي علاج طبيعي (مرخص)",
        location: "الرياض، المملكة العربية السعودية",
        contract: "دوام كامل / دوام جزئي / عمل حر",
        compensation: "راتب تنافسي",
        department: "شبكة الرعاية",
        posted: "نُشر منذ 3 أيام",
        shareJob: "مشاركة الوظيفة",
        aboutTitle: "عن عَون",
        about:
          "نحن منصة رقمية تهدف لجعل العلاج الطبيعي متاحًا للجميع في المملكة...",
        jobDescTitle: "وصف الوظيفة",
        responsibilities: [
          "تقييم حالة المرضى ووضع خطط العلاج المناسبة",
          "تنفيذ جلسات العلاج الطبيعي وفقاً للمعايير المهنية",
          "توثيق التقدم وكتابة التقارير الطبية",
          "متابعة المرضى وتقييم النتائج",
          "تقديم الاستشارات عبر المنصات الرقمية",
          "تثقيف المرضى حول التمارين المنزلية",
          "الالتزام بمعايير الخصوصية والسرية الطبية",
        ],
        requirements: [
          "ترخيص ساري من هيئة التخصصات الصحية",
          "بكالوريوس في العلاج الطبيعي أو أعلى",
          "خبرة لا تقل عن سنة",
          "إجادة العربية أو الإنجليزية",
          "حق العمل في السعودية",
        ],
        benefits: [
          "مرونة في تحديد مواعيد العمل",
          "دعم في جذب المرضى عبر المنصة",
          "أدوات تقنية متقدمة",
          "دفعات شهرية",
          "دعم فني مستمر",
        ],
        process: [
          "مراجعة الملف الشخصي",
          "التحقق من الوثائق",
          "مكالمة تدريبية",
          "البدء في استقبال المرضى",
        ],
        applyNow: "أريد التقديم",
        contactUs: "أسئلة؟ تواصل معنا",
      }
    : {
        jobTitle: "Physiotherapist (Licensed)",
        location: "Riyadh, Saudi Arabia",
        contract: "Full-time / Part-time / Freelance",
        compensation: "Competitive Salary",
        department: "Care Network",
        posted: "Posted 3 days ago",
        shareJob: "Share Job",
        aboutTitle: "About Awn",
        about:
          "We are a digital platform making physiotherapy accessible to everyone...",
        jobDescTitle: "Job Description",
        responsibilities: [
          "Assess patient conditions and develop treatment plans",
          "Deliver physiotherapy sessions",
          "Document progress and medical reports",
          "Follow up with patients",
          "Provide consultations online",
          "Educate patients on exercises",
          "Maintain confidentiality",
        ],
        requirements: [
          "Active SCFHS license",
          "Bachelor's degree or higher",
          "1+ year experience",
          "Fluency in Arabic or English",
          "Right to work in KSA",
        ],
        benefits: [
          "Flexible scheduling",
          "Patient acquisition support",
          "Advanced tools",
          "Monthly payments",
          "Technical support",
        ],
        process: [
          "Profile review",
          "Document verification",
          "Training call",
          "Start receiving patients",
        ],
        applyNow: "I'm Interested",
        contactUs: "Questions? Contact Us",
      };

  const handleShare = async () => {
    const shareData = {
      title: content.jobTitle,
      text: `${content.jobTitle} - ${content.location}`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        alert(isArabic ? "تم نسخ الرابط!" : "Link copied!");
      }
    } catch (err) {
      await navigator.clipboard.writeText(shareData.url);
      alert(isArabic ? "تم نسخ الرابط!" : "Link copied!");
    }
  };

  if (showApplication) {
    return (
      <JobApplicationForm
        locale={locale}
        onBack={() => setShowApplication(false)}
      />
    );
  }

  return (
    <div
      className="min-h-screen bg-gray-50 dark:bg-gray-900"
      dir={isArabic ? "rtl" : "ltr"}
    >
 
        <div className="max-w-4xl mx-auto p-6">
        {/* Job Header */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 mb-6">
          <div className="flex flex-col lg:flex-row justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {content.jobTitle}
              </h1>

              <div className="flex gap-4 text-gray-600 dark:text-gray-300 mb-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <MapPin size={16} />
                  <span>{content.location}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Clock size={16} />
                  <span>{content.contract}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Users size={16} />
                  <span>{content.department}</span>
                </div>
              </div>

              <div className="text-lg font-semibold text-emerald-600 mb-2">
                {content.compensation}
              </div>

              <div className="text-sm text-gray-500">{content.posted}</div>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                onClick={() => setShowApplication(true)}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {content.applyNow}
              </Button>

              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 size={16} className="mr-1" />
                {content.shareJob}
              </Button>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            {content.aboutTitle}
          </h2>
          <p className="text-gray-600 dark:text-gray-300">{content.about}</p>
        </div>

        {/* Job Description */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 mb-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-900 dark:text-white">
            {content.jobDescTitle}
          </h2>

          {/* Responsibilities */}
          <div className="mb-8">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">
              {isArabic ? "المسؤوليات" : "Responsibilities"}
            </h3>
            <ul className="space-y-3">
              {content.responsibilities.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <CheckCircle size={16} className="text-emerald-600 mt-1" />
                  <span className="text-gray-600 dark:text-gray-300">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Requirements */}
          <div className="mb-8">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">
              {isArabic ? "المتطلبات" : "Requirements"}
            </h3>
            <ul className="space-y-3">
              {content.requirements.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <CheckCircle size={16} className="text-emerald-600 mt-1" />
                  <span className="text-gray-600 dark:text-gray-300">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Benefits */}
          <div className="mb-8">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">
              {isArabic ? "ما ستحصل عليه" : "What You Get"}
            </h3>
            <ul className="space-y-3">
              {content.benefits.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <CheckCircle size={16} className="text-emerald-600 mt-1" />
                  <span className="text-gray-600 dark:text-gray-300">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Process */}
          <div>
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">
              {isArabic ? "عملية التقديم" : "Application Process"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {content.process.map((step, i) => (
                <div
                  key={i}
                  className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="w-8 h-8 bg-emerald-600 text-white rounded-full mx-auto flex items-center justify-center mb-2">
                    {i + 1}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {step}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8 text-center">
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            {isArabic ? "مستعد للانضمام؟" : "Ready to Join?"}
          </h3>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => setShowApplication(true)}
              size="lg"
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {content.applyNow}
            </Button>

            <Button variant="outline" size="lg" asChild>
              <Link href={`/${locale}/contact`}>
                {content.contactUs}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}