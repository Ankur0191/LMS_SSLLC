import { db } from "../../../lib/store.mjs";
import { notFound } from "next/navigation";
import { Award } from "lucide-react";
export default async function Verify({ params }) {
  const cert = await (
    await db()
  )
    .collection("certificates")
    .findOne({ _id: (await params).id });
  if (!cert) notFound();
  return (
    <article className="cert">
      <Award size={54} />
      <h2>SSLLC</h2>
      <small>Certificate of completion</small>
      <h1>{cert.name}</h1>has successfully completed<h2>{cert.title}</h2>
      <p>
        Issued{" "}
        {cert.created.toLocaleDateString("en-IN", {
          dateStyle: "long",
          timeZone: "Asia/Kolkata",
        })}
      </p>
      <footer>Verified by SSLLC · {cert._id}</footer>
    </article>
  );
}
