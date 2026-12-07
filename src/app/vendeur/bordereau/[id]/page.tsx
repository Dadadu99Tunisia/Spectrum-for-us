"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Loader2, Printer } from "lucide-react";

type Ship = {
  id: string; order_id: string; shop_id: string;
  method_type: "relay" | "home" | "pickup"; method_label: string | null;
  relay_point: { name?: string; address?: string; zip?: string; city?: string } | null;
  created_at: string;
  shops: { name: string; city: string | null; country: string | null } | null;
  orders: {
    shipping_name: string | null; shipping_phone: string | null; shipping_email: string | null;
    shipping_address: string | null; shipping_zip: string | null; shipping_city: string | null; shipping_country: string | null;
    created_at: string;
  } | null;
};
type Item = { quantity: number; products: { name: string; weight_grams: number | null } | null };

export default function BordereauPage() {
  const { id } = useParams<{ id: string }>();
  const [s, setS] = useState<Ship | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [notfound, setNotfound] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("order_shipments")
        .select("id, order_id, shop_id, method_type, method_label, relay_point, created_at, shops(name, city, country), orders(shipping_name, shipping_phone, shipping_email, shipping_address, shipping_zip, shipping_city, shipping_country, created_at)")
        .eq("id", id)
        .maybeSingle();
      if (!data) { setNotfound(true); return; }
      const ship = data as unknown as Ship;
      setS(ship);
      const { data: oi } = await supabase
        .from("order_items")
        .select("quantity, products(name, weight_grams)")
        .eq("order_id", ship.order_id);
      setItems((oi ?? []) as unknown as Item[]);
    })();
  }, [id]);

  if (notfound) return <div className="min-h-screen flex items-center justify-center font-hanken text-[#101014]/50">Bordereau introuvable.</div>;
  if (!s) return <div className="min-h-screen flex items-center justify-center gap-2 text-[#101014]/40"><Loader2 size={16} className="animate-spin" /> Chargement…</div>;

  const o = s.orders;
  const ref = s.order_id.slice(0, 8).toUpperCase();
  const totalWeight = items.reduce((acc, it) => acc + (it.products?.weight_grams ?? 0) * (it.quantity || 1), 0);

  const recipient = s.method_type === "relay" && s.relay_point
    ? { title: "Point relais", lines: [s.relay_point.name, s.relay_point.address, [s.relay_point.zip, s.relay_point.city].filter(Boolean).join(" ")].filter(Boolean) as string[], forName: o?.shipping_name }
    : { title: "Destinataire", lines: [o?.shipping_name, o?.shipping_address, [o?.shipping_zip, o?.shipping_city].filter(Boolean).join(" "), o?.shipping_country].filter(Boolean) as string[], forName: undefined };

  return (
    <div className="min-h-screen bg-white text-[#101014] print:bg-white">
      {/* Barre d'action (cachée à l'impression) */}
      <div className="print:hidden sticky top-0 bg-[#FBFAF8] border-b border-[#101014]/10 px-5 py-3 flex items-center justify-between">
        <span className="font-mono text-[11px] text-[#101014]/45">Bon d&apos;expédition · #{ref}</span>
        <button onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#101014] text-white font-hanken text-sm hover:brightness-125">
          <Printer size={15} /> Imprimer / Enregistrer en PDF
        </button>
      </div>

      {/* Bordereau */}
      <div className="mx-auto max-w-[620px] p-6 print:p-0 print:max-w-none">
        <div className="border-2 border-[#101014] rounded-2xl print:rounded-none overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 bg-[#101014] text-white">
            <span className="font-fraunces text-lg">Spectrum For Us</span>
            <span className="font-mono text-xs">Commande #{ref}</span>
          </div>

          <div className="grid grid-cols-2 gap-0">
            {/* Expéditeur */}
            <div className="p-5 border-r border-[#101014]/20">
              <p className="font-mono text-[9px] uppercase tracking-widest text-[#101014]/45 mb-1.5">Expéditeur·rice</p>
              <p className="font-hanken text-[15px] font-semibold">{s.shops?.name ?? "—"}</p>
              <p className="font-hanken text-[13px] text-[#101014]/70">
                {[s.shops?.city, s.shops?.country].filter(Boolean).join(", ") || <span className="text-[#101014]/30">(complète ton adresse à la main)</span>}
              </p>
            </div>
            {/* Destinataire */}
            <div className="p-5 bg-[#101014]/[0.03]">
              <p className="font-mono text-[9px] uppercase tracking-widest text-[#101014]/45 mb-1.5">{recipient.title}</p>
              {recipient.forName && <p className="font-hanken text-[13px] text-[#101014]/70">Pour : <strong>{recipient.forName}</strong></p>}
              {recipient.lines.length
                ? recipient.lines.map((l, i) => <p key={i} className={`font-hanken ${i === 0 ? "text-[15px] font-semibold" : "text-[13px] text-[#101014]/70"}`}>{l}</p>)
                : <p className="font-hanken text-[13px] text-[#101014]/30">—</p>}
              {o?.shipping_phone && <p className="font-mono text-[12px] text-[#101014]/70 mt-1">📞 {o.shipping_phone}</p>}
            </div>
          </div>

          {/* Contenu */}
          <div className="px-5 py-4 border-t border-[#101014]/20">
            <p className="font-mono text-[9px] uppercase tracking-widest text-[#101014]/45 mb-2">Contenu du colis</p>
            <table className="w-full">
              <tbody>
                {items.map((it, i) => (
                  <tr key={i} className="border-b border-[#101014]/8 last:border-0">
                    <td className="py-1.5 font-hanken text-[13.5px]">{it.products?.name ?? "Article"}</td>
                    <td className="py-1.5 font-mono text-[12px] text-[#101014]/55 text-right whitespace-nowrap">× {it.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pied : mode + poids + date */}
          <div className="px-5 py-3 border-t border-[#101014]/20 flex flex-wrap items-center justify-between gap-2 bg-[#101014]/[0.02]">
            <span className="font-mono text-[11px] text-[#101014]/60">{s.method_label ?? s.method_type}</span>
            {totalWeight > 0 && <span className="font-mono text-[11px] text-[#101014]/60">Poids : {totalWeight >= 1000 ? `${(totalWeight / 1000).toFixed(2)} kg` : `${totalWeight} g`}</span>}
            <span className="font-mono text-[11px] text-[#101014]/40">{new Date(o?.created_at ?? s.created_at).toLocaleDateString("fr-FR")}</span>
          </div>
        </div>

        <p className="print:hidden font-hanken text-[12px] text-[#101014]/45 mt-4 leading-relaxed">
          Imprime ce bon et colle-le sur le colis (ou recopie l&apos;adresse). Pour un point relais, présente aussi ton numéro d&apos;expédition créé chez le transporteur. Pense à saisir le n° de suivi dans « Mes commandes » une fois le colis déposé.
        </p>
      </div>
    </div>
  );
}
