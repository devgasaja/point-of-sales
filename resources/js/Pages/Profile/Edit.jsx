import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { Head } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Card from "@/Components/UI/Card";
import PageHeader from '@/Components/UI/PageHeader';

export default function Edit() {
    return (
        <>
            <Head title="Profile" />

            <div className="space-y-4">
                <PageHeader title="Profile" />

                <Card className="shadow-sm sm:p-8">
                    <UpdateProfileInformationForm className="max-w-xl" />
                </Card>

                <Card className="shadow-sm sm:p-8">
                    <UpdatePasswordForm className="max-w-xl" />
                </Card>

                <Card className="shadow-sm sm:p-8">
                    <DeleteUserForm className="max-w-xl" />
                </Card>
            </div>
        </>
    );
}

Edit.layout = (page) => <DashboardLayout children={page} />;