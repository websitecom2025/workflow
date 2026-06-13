import ClientPortal from '../page';

export default function KapsterDirectBooking({ params }) {
  // Pass the kapsterSlug to the main component to override the view
  return <ClientPortal params={params} overrideKapsterSlug={params.kapsterSlug} />;
}
