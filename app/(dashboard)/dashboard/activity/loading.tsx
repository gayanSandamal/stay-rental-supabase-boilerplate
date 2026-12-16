import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Tr } from '@/lib/i18n/client';

export default function ActivityPageSkeleton() {
  return (
    <section className="flex-1 p-4 lg:p-8">
      <h1 className="text-lg lg:text-2xl font-medium text-gray-900 mb-6">
        <Tr>Activity Log</Tr>
      </h1>
      <Card>
        <CardHeader>
          <CardTitle><Tr>Recent Activity</Tr></CardTitle>
        </CardHeader>
        <CardContent className="min-h-[88px]" />
      </Card>
    </section>
  );
}
