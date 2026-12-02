import { EmptyState, PageHeading } from '@/components/DirectoryUI';
export default function NotFound() {
 return <div className="full-width-page"><PageHeading title="Page not found" description="This link may have changed, or the page is no longer available."/><EmptyState title="Let’s find your next useful tool" description="Browse approved products or use search to find a product by name." href="/products" label="Browse products"/></div>;
}
