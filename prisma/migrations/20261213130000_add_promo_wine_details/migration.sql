-- AlterTable
ALTER TABLE "PromoWine" ADD COLUMN     "description" TEXT,
ADD COLUMN     "imageUrl" TEXT;

-- Pictures and short descriptions from the winery shop
UPDATE "PromoWine" SET "description" = 'מענבי קריניאן וסירה ממזכרת בתיה. גוון כתום, גוף קל וארומות פרחוניות עם נגיעות מלון ואבטיח.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/%D7%98%D7%9C%D7%99%D7%94-2025-scaled.webp' WHERE "id" = 'promo-talia';
UPDATE "PromoWine" SET "description" = 'מענבי פרנץ'' קולומברד ממזכרת בתיה. אגס, גויאבה וליצ''י, חמיצות נעימה וסיומת מרעננת.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/%D7%90%D7%9C%D7%94-%D7%A4%D7%A8%D7%A0%D7%A5-2025-scaled.webp' WHERE "id" = 'promo-ella-french';
UPDATE "PromoWine" SET "description" = 'מענבי גוורצטרמינר משומריה. כוכב אניס, ציפורן ופיטנגו, עם מינרליות מודגשת.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/%D7%90%D7%9C%D7%94-%D7%92%D7%95%D7%95%D7%A8%D7%A5-2025-scaled.webp' WHERE "id" = 'promo-ella-gewurz';
UPDATE "PromoWine" SET "description" = 'קריניאן צעיר מכרמים ים תיכוניים. אדום רענן, פירותי וקליל. מומלץ להגיש קר.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/hf_20260712_120014_316ec534-c738-4686-95a9-40e5c236fc70.webp' WHERE "id" = 'promo-raanan-carignan';
UPDATE "PromoWine" SET "description" = 'מענבי ביתוני, זן מקומי, מגוש עציון. אדום קל, פירותי ומעט פראי. מומלץ להגיש קר.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/hf_20260712_113636_0a6a2e25-45ec-4af4-9157-7a996db241af.webp' WHERE "id" = 'promo-raanan-bituni';
UPDATE "PromoWine" SET "description" = 'פטיט סירה, ארגמן, קריניאן וסירה. 12 חודשים בחביות אלון צרפתי. פרי שחור וגוף מלא.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/%D7%AA%D7%9E%D7%A8%D7%94-2024-scaled.webp' WHERE "id" = 'promo-tamara';
UPDATE "PromoWine" SET "description" = 'מרלו וקברנה פרנק משילה. 12 חודשים בחבית. טאנין רך, פלפל שחור ופרי אדום.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/%D7%A9%D7%A7%D7%9E%D7%94-2024-scaled.webp' WHERE "id" = 'promo-shikma';
UPDATE "PromoWine" SET "description" = 'ממסך בהובלת קברנה סוביניון. 12 חודשים בחבית. גוף מלא, דובדבן וקסיס.', "imageUrl" = 'https://munitz-winery.co.il/wp-content/uploads/2026/04/%D7%A2%D7%A8%D7%91%D7%94-2024-scaled.webp' WHERE "id" = 'promo-arava';

UPDATE "PromoWine" SET "color" = 'רוזה' WHERE "id" = 'promo-talia';
UPDATE "PromoWine" SET "color" = 'אדום' WHERE "id" IN ('promo-raanan-carignan', 'promo-raanan-bituni');
-- Taken off the offer; an administrator can show it again or delete it
UPDATE "PromoWine" SET "isActive" = false WHERE "id" = 'promo-ella-vivania';
