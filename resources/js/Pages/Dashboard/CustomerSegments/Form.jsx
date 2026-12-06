import { Head, Link, useForm } from '@inertiajs/react';
import Card from '@/Components/UI/Card';
import FormActions from '@/Components/UI/FormActions';
import Button from '@/Components/UI/Button';
import Checkbox from '@/Components/UI/Checkbox';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import Select from '@/Components/UI/Select';
import Textarea from '@/Components/UI/Textarea';
import PageHeader from '@/Components/UI/PageHeader';
import { IconArrowLeft, IconDeviceFloppy, IconUsersGroup } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

export default function Form({ mode = 'create', segment = null }) {
    const { t } = useTranslation();
    const isEdit = mode === 'edit';
    const { data, setData, post, put, processing, errors } = useForm({
        name: segment?.name ?? '',
        type: segment?.type ?? 'manual',
        is_active: Boolean(segment?.is_active ?? true),
        description: segment?.description ?? '',
        auto_rule_type: segment?.auto_rule_type ?? 'spending',
        rule_config: {
            min_total_spent: String(segment?.rule_config?.min_total_spent ?? 1500000),
            min_transaction_count: String(segment?.rule_config?.min_transaction_count ?? 5),
            recent_days: String(segment?.rule_config?.recent_days ?? 45),
            inactivity_days_min: String(segment?.rule_config?.inactivity_days_min ?? 30),
            require_outstanding_receivable: Boolean(
                segment?.rule_config?.require_outstanding_receivable ?? true,
            ),
            overdue_only: Boolean(segment?.rule_config?.overdue_only ?? false),
        },
    });

    const submit = (event) => {
        event.preventDefault();

        if (isEdit) {
            put(route('customer-segments.update', segment.id));
            return;
        }

        post(route('customer-segments.store'));
    };

    const setRuleConfig = (key, value) => {
        setData('rule_config', {
            ...data.rule_config,
            [key]: value,
        });
    };

    return (
        <>
            <Head title={isEdit ? 'Edit Segment Customer' : 'Buat Segment Customer'} />

            <div className="w-full">
                <Button as={Link} href={route('customer-segments.index')}>
                    <IconArrowLeft size={18} />
                    Kembali ke segment customer
                </Button>
                <PageHeader
                    title={isEdit ? 'Edit Segment Customer' : 'Buat Segment Customer'}
                    description="Kelompokkan customer secara manual atau otomatis berdasarkan perilaku bisnis."
                />

                <form onSubmit={submit} className="space-y-4">
                    <Card>
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                                <IconUsersGroup size={22} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    Informasi Segment
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Segment manual bisa diatur per customer, segment otomatis
                                    dihitung oleh sistem.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Nama Segment" error={errors.name}>
                                <Input
                                    type="text"
                                    value={data.name}
                                    onChange={(event) => setData('name', event.target.value)}
                                />
                            </Field>
                            <Field label="Tipe Segment">
                                <Select
                                    value={data.type}
                                    onChange={(event) => setData('type', event.target.value)}
                                >
                                    <option value="manual">Manual Tag</option>
                                    <option value="auto">Auto Segment</option>
                                </Select>
                            </Field>
                            <Field label="Deskripsi" className="md:col-span-2">
                                <Textarea
                                    rows="3"
                                    value={data.description}
                                    onChange={(event) => setData('description', event.target.value)}
                                />
                            </Field>
                            <Field label="Segment aktif">
                                <Checkbox
                                    checked={data.is_active}
                                    onChange={(event) => setData('is_active', event.target.checked)}
                                />
                            </Field>
                        </div>
                    </Card>

                    {data.type === 'auto' && (
                        <Card>
                            <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">
                                Rule Auto Segment
                            </h2>
                            <div className="grid gap-4 md:grid-cols-2">
                                <Field label="Rule Type">
                                    <Select
                                        value={data.auto_rule_type}
                                        onChange={(event) =>
                                            setData('auto_rule_type', event.target.value)
                                        }
                                    >
                                        <option value="spending">Spending</option>
                                        <option value="purchase_frequency">
                                            Purchase Frequency
                                        </option>
                                        <option value="receivable_behavior">
                                            Receivable Behavior
                                        </option>
                                    </Select>
                                </Field>

                                {data.auto_rule_type === 'spending' && (
                                    <Field label="Minimum Total Belanja">
                                        <Input
                                            type="number"
                                            min="0"
                                            value={data.rule_config.min_total_spent}
                                            onChange={(event) =>
                                                setRuleConfig('min_total_spent', event.target.value)
                                            }
                                        />
                                    </Field>
                                )}

                                {data.auto_rule_type === 'purchase_frequency' && (
                                    <>
                                        <Field label="Minimum Jumlah Transaksi">
                                            <Input
                                                type="number"
                                                min="0"
                                                value={data.rule_config.min_transaction_count}
                                                onChange={(event) =>
                                                    setRuleConfig(
                                                        'min_transaction_count',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                        <Field label="Recent Days / Inactivity Days">
                                            <Input
                                                type="number"
                                                min="1"
                                                value={
                                                    data.name.toLowerCase().includes('inactive')
                                                        ? data.rule_config.inactivity_days_min
                                                        : data.rule_config.recent_days
                                                }
                                                onChange={(event) =>
                                                    setRuleConfig(
                                                        data.name.toLowerCase().includes('inactive')
                                                            ? 'inactivity_days_min'
                                                            : 'recent_days',
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </>
                                )}

                                {data.auto_rule_type === 'receivable_behavior' && (
                                    <div className="md:col-span-2 space-y-3">
                                        <Field label="Harus punya piutang outstanding">
                                            <Checkbox
                                                checked={
                                                    data.rule_config.require_outstanding_receivable
                                                }
                                                onChange={(event) =>
                                                    setRuleConfig(
                                                        'require_outstanding_receivable',
                                                        event.target.checked,
                                                    )
                                                }
                                            />
                                        </Field>
                                        <Field label="Hanya piutang overdue">
                                            <Checkbox
                                                checked={data.rule_config.overdue_only}
                                                onChange={(event) =>
                                                    setRuleConfig(
                                                        'overdue_only',
                                                        event.target.checked,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                )}
                            </div>
                        </Card>
                    )}

                    <FormActions>
                        <Button as={Link} href={route('customer-segments.index')}>
                            {t('common.buttons.cancel')}
                        </Button>
                        <Button type="submit" disabled={processing}>
                            <IconDeviceFloppy size={18} />
                            {processing ? t('common.buttons.saving') : 'Simpan Segment'}
                        </Button>
                    </FormActions>
                </form>
            </div>
        </>
    );
}
