import { FaqList } from '@/components/content/FaqList';
import { HOME_FAQS } from './homeData';

export function HomeFaq() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-8 md:max-w-3xl md:pb-16">
      <FaqList faqs={HOME_FAQS} />
    </div>
  );
}
