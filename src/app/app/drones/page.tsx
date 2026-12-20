import type { Metadata } from "next";
import { categoryLabel, classLabel, subCategoryLabel } from "@/config/drone";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DeleteDroneButton, DroneForm } from "@/components/dashboard/DroneForm";
import { EmptyRow, Panel, tableClass, tdClass, thClass } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "My Drones" };

export default async function DronesPage() {
  await requireUser("operator");
  const supabase = await createClient();
  const { data } = await supabase.from("drones").select("id, name, category, sub_category, drone_class, mtow_kg, range_km").order("created_at");
  const drones = data ?? [];

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title={`Drones (${drones.length})`}>
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Name</th>
                  <th className={thClass}>Category</th>
                  <th className={thClass}>Sub category</th>
                  <th className={thClass}>Class</th>
                  <th className={thClass}>Weight</th>
                  <th className={thClass}>Range</th>
                  <th className={thClass}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {drones.length === 0 ? (
                  <EmptyRow colSpan={7}>No drones yet. Add your first drone using the form.</EmptyRow>
                ) : (
                  drones.map((d) => (
                    <tr key={d.id}>
                      <td className={`${tdClass} font-semibold`}>{d.name}</td>
                      <td className={tdClass}>{categoryLabel(d.category)}</td>
                      <td className={tdClass}>{subCategoryLabel(d.sub_category)}</td>
                      <td className={tdClass}>{classLabel(d.drone_class)}</td>
                      <td className={tdClass}>{d.mtow_kg} kg</td>
                      <td className={tdClass}>{d.range_km} km</td>
                      <td className={`${tdClass} text-right`}>
                        <DeleteDroneButton id={d.id} name={d.name} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Add a drone">
          <DroneForm />
        </Panel>
      </div>
    </>
  );
}
