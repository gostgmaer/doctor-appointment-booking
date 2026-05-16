import { BookingPageClient } from '../../../components/BookingPageClient';

export default async function BookingPage({ params }: { params: Promise<{ doctorId: string }> }) {
  const { doctorId } = await params;
  return <BookingPageClient doctorId={doctorId} />;
}