import CustomerApp from './CustomerApp';
import { CATEGORIES } from '@/lib/constants';

export const metadata = { title: 'Book a worker · Pehchaan' };

export default async function CustomerPage({ searchParams }) {
  const { category } = await searchParams;
  return <CustomerApp initialCategory={CATEGORIES.includes(category) ? category : 'All'} />;
}
