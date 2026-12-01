ALTER TABLE "Payment" ADD COLUMN "payHeroReference" TEXT;

CREATE UNIQUE INDEX "Payment_payHeroReference_key" ON "Payment"("payHeroReference");
