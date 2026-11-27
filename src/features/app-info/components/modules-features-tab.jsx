import { Controller } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { FEATURE_TOGGLES, MODULE_REGISTRY } from '../schemas/app-info.schema';
import { SettingsRow, SettingsSectionCard } from './settings-section-card';

export function ModulesFeaturesTab({ form, canManage }) {
  const { control } = form;

  return (
    <div className="space-y-5">
      {/* Card 1: Registry Modul Enterprise */}
      <SettingsSectionCard title="Registry Modul Enterprise">
        {MODULE_REGISTRY.map((mod, idx) => (
          <div key={mod.key}>
            <SettingsRow
              label={mod.label}
              htmlFor={`flag-${mod.key}`}
              description={mod.description}
              align="start"
            >
              <Controller
                control={control}
                name={`feature_flags.${mod.key}`}
                render={({ field }) => {
                  const enabled = Boolean(field.value);
                  return (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Switch
                          id={`flag-${mod.key}`}
                          size="sm"
                          disabled={!canManage}
                          checked={enabled}
                          onCheckedChange={field.onChange}
                        />
                        <Label
                          htmlFor={`flag-${mod.key}`}
                          className="text-2sm font-normal"
                        >
                          {enabled ? 'Aktif' : 'Nonaktif'}
                        </Label>
                      </div>
                      <Badge
                        size="sm"
                        variant={
                          mod.stage === 'Aktif' ? 'success' : 'secondary'
                        }
                        appearance="light"
                      >
                        {mod.stage}
                      </Badge>
                    </div>
                  );
                }}
              />
            </SettingsRow>
            {idx < MODULE_REGISTRY.length - 1 && <Separator className="mt-5" />}
          </div>
        ))}
      </SettingsSectionCard>

      {/* Card 2: Feature Flags Sistem */}
      <SettingsSectionCard title="Feature Flags Operasional">
        {FEATURE_TOGGLES.map((flag, idx) => (
          <div key={flag.key}>
            <SettingsRow
              label={flag.label}
              htmlFor={`flag-${flag.key}`}
              description={flag.description}
              align="start"
            >
              <Controller
                control={control}
                name={`feature_flags.${flag.key}`}
                render={({ field }) => {
                  const enabled = Boolean(field.value);
                  return (
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`flag-${flag.key}`}
                        size="sm"
                        disabled={!canManage}
                        checked={enabled}
                        onCheckedChange={field.onChange}
                      />
                      <Label
                        htmlFor={`flag-${flag.key}`}
                        className="text-2sm font-normal"
                      >
                        {enabled ? 'Aktif' : 'Nonaktif'}
                      </Label>
                    </div>
                  );
                }}
              />
            </SettingsRow>
            {idx < FEATURE_TOGGLES.length - 1 && <Separator className="mt-5" />}
          </div>
        ))}
      </SettingsSectionCard>
    </div>
  );
}
