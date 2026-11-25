"use client"

import { teacherApi } from "@/lib/client"
import { ErrorText, Loading, PageTitle, useLoad } from "@/components/dash"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BookingsSection,
  PackagesSection,
} from "./_components/bookings-section"
import {
  CoursesSection,
  GroupLessonsSection,
} from "./_components/courses-section"
import { HoursSection, RatesSection } from "./_components/rates-hours"
import { StatusBadge, type LiveStatus } from "./_components/shared"
import { StatusSection } from "./_components/status-section"

export default function LiveClassesPage() {
  const status = useLoad(() =>
    teacherApi<LiveStatus>("teacher/live-teaching/status")
  )
  const live = status.data

  return (
    <div>
      <PageTitle actions={live && <StatusBadge status={live.status} />}>
        Live classes
      </PageTitle>
      {status.loading && !live && <Loading />}
      <ErrorText>{status.error}</ErrorText>
      {live && (
        <Tabs
          defaultValue={live.status === "approved" ? "bookings" : "application"}
        >
          <TabsList className="flex-wrap">
            <TabsTrigger value="application">Application</TabsTrigger>
            <TabsTrigger value="hours">Prices and hours</TabsTrigger>
            <TabsTrigger value="bookings">1:1 bookings</TabsTrigger>
            <TabsTrigger value="packages">Packages</TabsTrigger>
            <TabsTrigger value="courses">Live courses</TabsTrigger>
          </TabsList>
          <TabsContent value="application" className="pt-4">
            <StatusSection live={live} reload={status.reload} />
          </TabsContent>
          <TabsContent value="hours" className="pt-4">
            <RatesSection onSaved={status.reload} />
            <HoursSection onSaved={status.reload} />
          </TabsContent>
          <TabsContent value="bookings" className="pt-4">
            <BookingsSection />
          </TabsContent>
          <TabsContent value="packages" className="pt-4">
            <PackagesSection />
          </TabsContent>
          <TabsContent value="courses" className="pt-4">
            <CoursesSection />
            <GroupLessonsSection />
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
