"use server";

import { revalidatePath } from "next/cache";
import { deleteInquiry, updateInquiry, type InquiryStatus } from "@/app/lib/inquiries";

export async function setInquiryStatusAction(id: string, status: InquiryStatus) {
    await updateInquiry(id, { status });
    revalidatePath("/admin/poptavky");
    revalidatePath("/admin");
}

export async function deleteInquiryAction(id: string) {
    await deleteInquiry(id);
    revalidatePath("/admin/poptavky");
    revalidatePath("/admin");
}
