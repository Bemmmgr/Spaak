import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, Calendar, User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Rating from "@/components/shared/product/rating";
import { formatDateTime, type SiteLocale } from "@/lib/utils";
import type { getProductReviews } from "@/lib/data/reviews";
import ReviewForm from "./review-form";

type Props = {
  productId: string;
  productSlug: string;
  rating: number;
  numReviews: number;
  data: Awaited<ReturnType<typeof getProductReviews>>;
};

// Reviews from customers who received the product, with the spread of stars
const ReviewList = ({ productId, productSlug, rating, numReviews, data }: Props) => {
  const t = useTranslations("Reviews");
  const locale = useLocale() as SiteLocale;
  const { reviews, perStar, access, mine } = data;

  return (
    <div className="grid gap-8 md:grid-cols-[16rem_1fr]">
      <aside className="space-y-4">
        <div>
          {numReviews > 0 && (
            <>
              <p className="font-heading text-6xl leading-none font-bold">{rating.toFixed(1).replace(".", locale === "nl" ? "," : ".")}</p>
              <Rating value={rating} />
            </>
          )}
          <p className="text-sm text-muted-foreground">{t("basedOn", { count: numReviews })}</p>
        </div>
        <ul className="space-y-1 text-sm" aria-label={t("breakdown")}>
          {perStar.map(({ stars, count }) => (
            <li key={stars} className="flex items-center gap-2">
              <span className="w-10">{t("starsShort", { stars })}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-border" aria-hidden>
                <span className="block h-full rounded-full bg-foreground" style={{ width: numReviews ? `${(count / numReviews) * 100}%` : 0 }} />
              </span>
              <span className="w-6 text-right text-muted-foreground">{count}</span>
            </li>
          ))}
        </ul>

        {access === "canReview" && <ReviewForm productId={productId} mine={mine} />}
        {access === "notReceived" && <p className="text-sm text-muted-foreground">{t("onlyBuyers")}</p>}
        {access === "signedOut" && (
          <p className="text-sm">
            {t.rich("signInToReview", {
              link: (chunks) => (
                <Link className="link" href={`/sign-in?callbackUrl=/${locale}/product/${productSlug}`}>
                  {chunks}
                </Link>
              ),
            })}
          </p>
        )}
      </aside>

      <div className="flex flex-col gap-3">
        {reviews.length === 0 && <p>{t("noReviews")}</p>}
        {reviews.map((review) => (
          <Card key={review.id}>
            <CardHeader>
              <Rating value={review.rating} />
              <CardTitle>{review.title}</CardTitle>
              <CardDescription className="whitespace-pre-line">{review.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center">
                  <User className="mr-1 h-3 w-3" />
                  {review.author}
                </span>
                {review.isVerifiedPurchase && (
                  <span className="flex items-center text-success">
                    <BadgeCheck className="mr-1 h-3 w-3" />
                    {t("verified")}
                  </span>
                )}
                <span className="flex items-center">
                  <Calendar className="mr-1 h-3 w-3" />
                  {formatDateTime(review.createdAt, locale).dateOnly}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ReviewList;
