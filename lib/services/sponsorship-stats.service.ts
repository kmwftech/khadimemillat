import connectDB from '@/lib/db';
import Category from '@/models/Category';
import FamilyMember from '@/models/FamilyMember';

export interface CategorySponsorshipStat {
  _id: string;
  slug: string;
  label: string;
  description?: string;
  defaultMonthlyAmount?: number;
  availableBeneficiaries: number;
  sponsoredBeneficiaries: number;
  totalBeneficiaries: number;
}

export interface SponsorshipStatsResponse {
  categories: CategorySponsorshipStat[];
  summary: {
    totalCategories: number;
    totalAvailableBeneficiaries: number;
    totalSponsoredBeneficiaries: number;
    totalBeneficiaries: number;
  };
}

/**
 * Retrieves unified sponsorship statistics across all active categories.
 * Used by both /sponsor page and public stats API endpoints to guarantee identical data.
 */
export async function getSponsorshipStats(): Promise<SponsorshipStatsResponse> {
  await connectDB();

  // Get active sponsorship categories
  const categories = await Category.find({
    type: 'sponsorship',
    active: true
  }).lean();

  // Get available beneficiaries for each category
  const categoriesWithBeneficiaries: CategorySponsorshipStat[] = await Promise.all(
    categories.map(async (category: any) => {
      const availableBeneficiaries = await FamilyMember.find({
        'sponsorship.availableForSponsorship': true,
        'sponsorship.category': category.slug,
        'sponsorship.isSponsored': { $ne: true }
      }).select('age relationship healthStatus hasDisability sponsorship').lean();

      const sponsoredBeneficiaries = await FamilyMember.find({
        'sponsorship.availableForSponsorship': true,
        'sponsorship.category': category.slug,
        'sponsorship.isSponsored': true
      }).select('age relationship healthStatus hasDisability sponsorship').lean();

      return {
        _id: category._id.toString(),
        slug: category.slug,
        label: category.label,
        description: category.description,
        defaultMonthlyAmount: category.defaultMonthlyAmount,
        availableBeneficiaries: availableBeneficiaries.length,
        sponsoredBeneficiaries: sponsoredBeneficiaries.length,
        totalBeneficiaries: availableBeneficiaries.length + sponsoredBeneficiaries.length
      };
    })
  );

  // Sort by available beneficiaries (descending order)
  categoriesWithBeneficiaries.sort((a, b) => b.availableBeneficiaries - a.availableBeneficiaries);

  const summary = {
    totalCategories: categoriesWithBeneficiaries.length,
    totalAvailableBeneficiaries: categoriesWithBeneficiaries.reduce((sum, c) => sum + c.availableBeneficiaries, 0),
    totalSponsoredBeneficiaries: categoriesWithBeneficiaries.reduce((sum, c) => sum + c.sponsoredBeneficiaries, 0),
    totalBeneficiaries: categoriesWithBeneficiaries.reduce((sum, c) => sum + c.totalBeneficiaries, 0)
  };

  return {
    categories: categoriesWithBeneficiaries,
    summary
  };
}
