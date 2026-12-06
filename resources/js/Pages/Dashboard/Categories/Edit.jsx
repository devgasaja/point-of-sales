import { useState } from 'react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Head, useForm, usePage, Link } from '@inertiajs/react';
import Card from '@/Components/UI/Card';
import FormActions from '@/Components/UI/FormActions';
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import FilePicker from '@/Components/UI/FilePicker';
import Input from '@/Components/UI/Input';
import Textarea from '@/Components/UI/Textarea';
import PageHeader from '@/Components/UI/PageHeader';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { IconDeviceFloppy, IconArrowLeft, IconPhoto } from '@tabler/icons-react';

export default function Edit({ category }) {
    const { errors } = usePage().props;
    const { t } = useTranslation();

    const { data, setData, post, processing } = useForm({
        id: category.id,
        name: category.name,
        description: category.description,
        image: '',
        _method: 'PUT',
    });

    const [imagePreview, setImagePreview] = useState(category.image || null);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setData('image', file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const submit = (e) => {
        e.preventDefault();
        post(route('categories.update', category.id), {
            onSuccess: () => toast.success('Kategori berhasil diperbarui'),
            onError: () => toast.error('Gagal memperbarui kategori'),
        });
    };

    return (
        <>
            <Head title="Edit Kategori" />

            <Link
                href={route('categories.index')}
                className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 mb-3"
            >
                <IconArrowLeft size={16} />
                Kembali ke Kategori
            </Link>
            <PageHeader title="Edit Kategori" description={category.name} />

            <form onSubmit={submit}>
                <div className="max-w-2xl">
                    <Card>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                                    <IconPhoto size={16} />
                                    Gambar
                                </h3>
                                <div className="aspect-video rounded-xl bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden mb-3">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <IconPhoto size={32} className="text-slate-400" />
                                    )}
                                </div>
                                <Field label="Upload Gambar" error={errors.image}>
                                    <FilePicker
                                        onChange={handleImageChange}
                                        accept="image/png,image/jpeg,image/webp"
                                        buttonLabel="Pilih Gambar"
                                        hint="PNG, JPG, atau WEBP. Maksimal 2 MB."
                                    />
                                </Field>
                            </div>

                            <div className="space-y-4">
                                <Field label="Nama Kategori" error={errors.name}>
                                    <Input
                                        type="text"
                                        placeholder="Masukkan nama"
                                        onChange={(e) => setData('name', e.target.value)}
                                        value={data.name}
                                    />
                                </Field>
                                <Field label="Deskripsi (opsional)" error={errors.description}>
                                    <Textarea
                                        placeholder="Deskripsi kategori"
                                        onChange={(e) => setData('description', e.target.value)}
                                        value={data.description}
                                        rows={4}
                                    />
                                </Field>
                            </div>
                        </div>

                        <FormActions className="mt-6">
                            <Button as={Link} href={route('categories.index')}>
                                {t('common.buttons.cancel')}
                            </Button>
                            <Button type="submit" disabled={processing} loading={processing}>
                                <IconDeviceFloppy size={18} />
                                {processing
                                    ? t('common.buttons.saving')
                                    : t('common.buttons.saveChanges')}
                            </Button>
                        </FormActions>
                    </Card>
                </div>
            </form>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;
