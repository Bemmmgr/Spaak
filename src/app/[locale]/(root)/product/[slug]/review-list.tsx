"use client";

import { useLocale, useTranslations } from "next-intl";
import type { SiteLocale } from "@/lib/utils";

import { Review } from "@/types";
import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import ReviewForm from "./review-form";
import { getReviews } from "@/lib/actions/review.actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Calendar, User } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import Rating from "@/components/shared/product/rating";

// review list component
const ReviewList = ({
  userId,
  productId,
  productSlug,
}: {
  userId: string;
  productId: string;
  productSlug: string;
}) => {
  const t = useTranslations("Reviews");
  const locale = useLocale();
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    const loadReviews = async () => {
      const response = await getReviews({ productId });
      setReviews(response.data);
    };

    loadReviews();
  }, [productId]);

  const reload = async () => {
    const response = await getReviews({ productId });
    setReviews([...response.data]);
  };

  return (
    <div className="space-y-4">
      {reviews.length === 0 && <div>{t("noReviews")}</div>}
      {userId ? (
        <ReviewForm
          userId={userId}
          productId={productId}
          onReviewSubmitted={reload}
        />
      ) : (
        <div>
          {t.rich("signInToReview", {
            link: (chunks) => (
              <Link className="link" href={`/sign-in?callbackUrl=/${locale}/product/${productSlug}`}>
                {chunks}
              </Link>
            ),
          })}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {/* reviews here */}
        {reviews.map((review) => (
          <Card key={review.id}>
            <CardHeader>
              <div className="flex-between">
                <CardTitle>{review.title}</CardTitle>
              </div>
              <CardDescription>{review.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-4 text-sm text-muted-foreground">
                <Rating value={review.rating} />
                <div className="flex items-center">
                  <User className="mr-1 h-3 w-3" />
                  {review.user ? review.user.name : t("anonymous")}
                </div>
                <div className="flex items-center">
                  <Calendar className="mr-1 h-3 w-3" />
                  {formatDateTime(review.createdAt, locale as SiteLocale).dateTime}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ReviewList;
