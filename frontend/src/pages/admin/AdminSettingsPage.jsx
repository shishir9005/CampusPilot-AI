import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { adminApi } from '../../services/domainServices';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../utils/formatters';
import { GlassButton, GlassCard, GlassInput, GlassLoadingIndicator } from '../../components/glass';

export function AdminSettingsPage() {
  const toast = useToast();
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState('');

  useEffect(() => {
    adminApi.listSettings().then(setSettings).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleSave = async (item) => {
    setSavingKey(item.key);
    try {
      await adminApi.updateSetting(item.key, { value: item.value });
      toast.success(`Saved ${item.key}`);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingKey('');
    }
  };

  if (loading) return <GlassLoadingIndicator label="Loading platform settings..." />;

  return (
    <div className="space-y-4 max-w-3xl">
      {settings.map((item) => (
        <GlassCard key={item.key}>
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <GlassInput
              className="flex-1"
              label={item.key}
              helperText={item.description}
              value={item.value}
              onChange={(e) =>
                setSettings((prev) =>
                  prev.map((s) => (s.key === item.key ? { ...s, value: e.target.value } : s))
                )
              }
            />
            <GlassButton loading={savingKey === item.key} onClick={() => handleSave(item)}>
              <Save className="w-4 h-4" /> Save
            </GlassButton>
          </div>
        </GlassCard>
      ))}
    </div>
  );
}
