"use server";
import { requireActionUser } from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";
import * as ops from "@/lib/server/ops/store";

/** Adds an item, or saves changes when the form carries an id. */
export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("editor");
    const id = str(fd, "id") || undefined;
    const p = await ops.saveProduct(
      me,
      {
        name: str(fd, "name"), kind: str(fd, "kind") as ops.ProductInput["kind"], description: str(fd, "description"), url: str(fd, "url"),
        chapter: str(fd, "chapter") as ops.ProductInput["chapter"], price: str(fd, "price"), imageUrl: str(fd, "imageUrl"),
      },
      id
    );
    return { ok: true, message: id ? "Saved." : `${p.name} added as a draft.` };
  });
}

export async function setProductStatus(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    await ops.setProductStatus(await requireActionUser("editor"), str(fd, "id"), str(fd, "status") === "live" ? "live" : "draft");
    return { ok: true };
  });
}

export async function deleteProduct(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    await ops.deleteProduct(await requireActionUser("editor"), str(fd, "id"));
    return { ok: true, message: "Deleted." };
  });
}
