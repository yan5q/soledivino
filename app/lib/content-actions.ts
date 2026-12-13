"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type {
    CarouselItem,
    Contact,
    FeaturedItem,
    InquirySettings,
    LegalPages,
    Product,
    SiteImages,
    SiteSettings,
    Winery,
} from "./content-types";
import {
    writeCarousel,
    writeContact,
    writeFeatured,
    writeInquirySettings,
    writeLegalPages,
    writeProducts,
    writeSiteImages,
    writeSiteSettings,
    writeWineries,
} from "./content";

function revalidateContent() {
    revalidateTag("content", "max");
}

export async function saveProducts(products: Product[]) {
    await writeProducts(products);
    revalidateContent();
}

export async function saveCarousel(items: CarouselItem[]) {
    await writeCarousel(items);
    revalidateContent();
}

export async function saveFeatured(items: FeaturedItem[]) {
    await writeFeatured(items);
    revalidateContent();
}

export async function saveContact(contact: Contact) {
    await writeContact(contact);
    revalidateContent();
}

export async function saveInquirySettings(settings: InquirySettings) {
    await writeInquirySettings(settings);
    revalidateContent();
}

export async function saveWineries(wineries: Winery[]) {
    await writeWineries(wineries);
    revalidateContent();
    revalidatePath("/vinarstvi");
    revalidatePath("/vinarstvi/[slug]", "page");
}

export async function saveLegalPages(pages: LegalPages) {
    await writeLegalPages(pages);
    revalidateContent();
    revalidatePath("/gdpr");
    revalidatePath("/podminky-poptavky");
}

export async function saveSiteSettings(settings: SiteSettings) {
    await writeSiteSettings(settings);
    revalidateContent();
    revalidatePath("/", "layout");
}

export async function saveSiteImages(images: SiteImages) {
    await writeSiteImages(images);
    revalidateContent();
    revalidatePath("/", "layout");
}
