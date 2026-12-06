import { useEffect } from 'react';
import { Head, useForm } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import Card from "@/Components/UI/Card";
import Button from '@/Components/UI/Button';
import Field from '@/Components/UI/Field';
import Input from '@/Components/UI/Input';
import PageHeader from '@/Components/UI/PageHeader';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        return () => {
            reset('password', 'password_confirmation');
        };
    }, [reset]);

    const submit = (e) => {
        e.preventDefault();

        post(route('password.store'));
    };

    return (
        <PublicLayout>
            <Head title="Reset Password" />

            <div className="mx-auto max-w-md px-4 py-12">
                <Card className="space-y-4 shadow-sm">
                    <PageHeader
                        title="Reset Password"
                        description="Choose a new password for your account."
                    />

                    <form onSubmit={submit} className="space-y-4">
                        <Field label="Email" error={errors.email}>
                            <Input
                                type="email"
                                name="email"
                                value={data.email}
                                autoComplete="username"
                                onChange={(e) => setData('email', e.target.value)}
                            />
                        </Field>

                        <Field label="Password" error={errors.password}>
                            <Input
                                type="password"
                                name="password"
                                value={data.password}
                                autoComplete="new-password"
                                autoFocus
                                onChange={(e) => setData('password', e.target.value)}
                            />
                        </Field>

                        <Field label="Confirm Password" error={errors.password_confirmation}>
                            <Input
                                type="password"
                                name="password_confirmation"
                                value={data.password_confirmation}
                                autoComplete="new-password"
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                            />
                        </Field>

                        <div className="flex items-center justify-end">
                            <Button type="submit" disabled={processing}>
                                Reset Password
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </PublicLayout>
    );
}