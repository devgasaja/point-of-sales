import DashboardLayout from '@/Layouts/DashboardLayout';
import SalesmanForm from './Form';

export default function SalesmenCreate({ outlets = [], users = [] }) {
    return <SalesmanForm outlets={outlets} users={users} />;
}

SalesmenCreate.layout = (page) => <DashboardLayout children={page} />;
