"use client";

import {
  Background,
  Navbar,
  CentralPanel,
  PanelHeader,
  PanelContent,
  PanelFooter,
} from "@/components/core";

export default function SettingsPage() {
  return (
    <>
      <Background />
      <Navbar />
      <CentralPanel className="max-w-[600px]">
        <PanelHeader>
          <span className="text-sm font-medium text-foreground/80">Ajustes</span>
        </PanelHeader>

        <PanelContent className="px-6 py-6">
          <div className="space-y-8 animate-in fade-in duration-500">
            {/* Evidence preferences */}
            <section className="space-y-4">
              <h3 className="text-sm font-medium text-foreground-secondary">
                Preferencias de evidencia
              </h3>
              <div className="space-y-2">
                <SettingToggle
                  label="Solo revisiones sistematicas"
                  description="Limitar resultados a meta-analisis y revisiones"
                />
                <SettingToggle
                  label="Excluir estudios observacionales"
                  description="Priorizar ensayos clinicos controlados"
                />
                <SettingToggle
                  label="Requerir RCT"
                  description="Solo mostrar evidencia de ensayos aleatorizados"
                />
              </div>
            </section>

            {/* About */}
            <section className="space-y-3 pt-4 border-t border-white/[0.04]">
              <h3 className="text-sm font-medium text-foreground-secondary">
                Informacion
              </h3>
              <div className="space-y-1 text-sm text-foreground-muted">
                <p>Comer Sano v1.0</p>
                <p className="text-foreground-muted/60">Consultas nutricionales basadas en evidencia</p>
              </div>
            </section>
          </div>
        </PanelContent>

        <PanelFooter />
      </CentralPanel>
    </>
  );
}

interface SettingToggleProps {
  label: string;
  description: string;
}

function SettingToggle({ label, description }: SettingToggleProps) {
  return (
    <label className="flex items-start gap-4 p-4 bg-white/[0.02] rounded-xl cursor-pointer hover:bg-white/[0.03] transition-colors">
      <input
        type="checkbox"
        className="mt-0.5 w-4 h-4 rounded border-white/20 bg-transparent text-accent focus:ring-accent/50 focus:ring-offset-0"
      />
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground/90">{label}</p>
        <p className="text-xs text-foreground-muted/70 mt-0.5">{description}</p>
      </div>
    </label>
  );
}
