-- Every order now says which promo it came from; the orders so far are all of the first one.
ALTER TABLE "PromoOrder" ADD COLUMN     "promoCode" TEXT NOT NULL DEFAULT 'Munitz01';
