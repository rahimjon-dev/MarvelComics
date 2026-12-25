-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "OnboardingState" AS ENUM ('START', 'AWAITING_LANGUAGE', 'AWAITING_NAME', 'COMPLETED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "telegramId" TEXT NOT NULL,
    "username" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "displayName" TEXT,
    "photoUrl" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "onboardingState" "OnboardingState" NOT NULL DEFAULT 'START',
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "accentColor" TEXT NOT NULL DEFAULT '#E62429',
    "coverUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Character" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "alias" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "accentColor" TEXT NOT NULL DEFAULT '#E62429',
    "isTrending" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Character_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comic" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "coverUrl" TEXT NOT NULL,
    "releaseYear" INTEGER NOT NULL,
    "issueNumber" INTEGER NOT NULL DEFAULT 1,
    "genre" TEXT NOT NULL,
    "series" TEXT NOT NULL,
    "author" TEXT,
    "illustrator" TEXT,
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "pageCount" INTEGER NOT NULL DEFAULT 0,
    "categoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Comic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComicCharacter" (
    "comicId" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,

    CONSTRAINT "ComicCharacter_pkey" PRIMARY KEY ("comicId","characterId")
);

-- CreateTable
CREATE TABLE "ComicPage" (
    "id" TEXT NOT NULL,
    "comicId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "caption" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComicPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favorite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "comicId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReadingProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "comicId" TEXT NOT NULL,
    "currentPage" INTEGER NOT NULL DEFAULT 1,
    "totalPages" INTEGER NOT NULL DEFAULT 1,
    "percentage" INTEGER NOT NULL DEFAULT 0,
    "bookmarkedPage" INTEGER,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "lastReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReadingProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedComic" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "storyline" TEXT NOT NULL,
    "characterDescriptions" JSONB NOT NULL,
    "artStyle" TEXT NOT NULL,
    "genre" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "pageCount" INTEGER NOT NULL,
    "panelsPerPage" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'READY',
    "coverUrl" TEXT,
    "disclaimer" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeneratedComic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedComicPage" (
    "id" TEXT NOT NULL,
    "generatedComicId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "title" TEXT,
    "layout" TEXT NOT NULL DEFAULT 'grid',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeneratedComicPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedComicPanel" (
    "id" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "panelNumber" INTEGER NOT NULL,
    "sceneDescription" TEXT NOT NULL,
    "dialogue" TEXT,
    "narration" TEXT,
    "charactersInScene" JSONB,
    "imageUrl" TEXT,
    "imagePrompt" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeneratedComicPanel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_telegramId_key" ON "User"("telegramId");

-- CreateIndex
CREATE INDEX "User_telegramId_idx" ON "User"("telegramId");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "Category_slug_idx" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "Category_sortOrder_idx" ON "Category"("sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Character_slug_key" ON "Character"("slug");

-- CreateIndex
CREATE INDEX "Character_slug_idx" ON "Character"("slug");

-- CreateIndex
CREATE INDEX "Character_isTrending_idx" ON "Character"("isTrending");

-- CreateIndex
CREATE UNIQUE INDEX "Comic_slug_key" ON "Comic"("slug");

-- CreateIndex
CREATE INDEX "Comic_categoryId_idx" ON "Comic"("categoryId");

-- CreateIndex
CREATE INDEX "Comic_releaseYear_idx" ON "Comic"("releaseYear");

-- CreateIndex
CREATE INDEX "Comic_popularity_idx" ON "Comic"("popularity");

-- CreateIndex
CREATE INDEX "Comic_isFeatured_idx" ON "Comic"("isFeatured");

-- CreateIndex
CREATE INDEX "Comic_series_idx" ON "Comic"("series");

-- CreateIndex
CREATE INDEX "Comic_createdAt_idx" ON "Comic"("createdAt");

-- CreateIndex
CREATE INDEX "ComicCharacter_characterId_idx" ON "ComicCharacter"("characterId");

-- CreateIndex
CREATE INDEX "ComicPage_comicId_idx" ON "ComicPage"("comicId");

-- CreateIndex
CREATE UNIQUE INDEX "ComicPage_comicId_pageNumber_key" ON "ComicPage"("comicId", "pageNumber");

-- CreateIndex
CREATE INDEX "Favorite_userId_idx" ON "Favorite"("userId");

-- CreateIndex
CREATE INDEX "Favorite_comicId_idx" ON "Favorite"("comicId");

-- CreateIndex
CREATE UNIQUE INDEX "Favorite_userId_comicId_key" ON "Favorite"("userId", "comicId");

-- CreateIndex
CREATE INDEX "ReadingProgress_userId_lastReadAt_idx" ON "ReadingProgress"("userId", "lastReadAt");

-- CreateIndex
CREATE INDEX "ReadingProgress_comicId_idx" ON "ReadingProgress"("comicId");

-- CreateIndex
CREATE UNIQUE INDEX "ReadingProgress_userId_comicId_key" ON "ReadingProgress"("userId", "comicId");

-- CreateIndex
CREATE INDEX "GeneratedComic_userId_createdAt_idx" ON "GeneratedComic"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "GeneratedComic_status_idx" ON "GeneratedComic"("status");

-- CreateIndex
CREATE INDEX "GeneratedComicPage_generatedComicId_idx" ON "GeneratedComicPage"("generatedComicId");

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedComicPage_generatedComicId_pageNumber_key" ON "GeneratedComicPage"("generatedComicId", "pageNumber");

-- CreateIndex
CREATE INDEX "GeneratedComicPanel_pageId_idx" ON "GeneratedComicPanel"("pageId");

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedComicPanel_pageId_panelNumber_key" ON "GeneratedComicPanel"("pageId", "panelNumber");

-- AddForeignKey
ALTER TABLE "Comic" ADD CONSTRAINT "Comic_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComicCharacter" ADD CONSTRAINT "ComicCharacter_comicId_fkey" FOREIGN KEY ("comicId") REFERENCES "Comic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComicCharacter" ADD CONSTRAINT "ComicCharacter_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComicPage" ADD CONSTRAINT "ComicPage_comicId_fkey" FOREIGN KEY ("comicId") REFERENCES "Comic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_comicId_fkey" FOREIGN KEY ("comicId") REFERENCES "Comic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReadingProgress" ADD CONSTRAINT "ReadingProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReadingProgress" ADD CONSTRAINT "ReadingProgress_comicId_fkey" FOREIGN KEY ("comicId") REFERENCES "Comic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedComic" ADD CONSTRAINT "GeneratedComic_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedComicPage" ADD CONSTRAINT "GeneratedComicPage_generatedComicId_fkey" FOREIGN KEY ("generatedComicId") REFERENCES "GeneratedComic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedComicPanel" ADD CONSTRAINT "GeneratedComicPanel_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "GeneratedComicPage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

