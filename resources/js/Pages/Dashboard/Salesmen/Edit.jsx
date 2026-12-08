import DashboardLayout from '@/Layouts/DashboardLayout';
import SalesmanForm from './Form';

export default function SalesmenEdit({ salesman, outlets = [], users = [] }) {
    return <SalesmanForm salesman={salesman} outlets={outlets} users={users} />;
}

SalesmenEdit.layout = (page) => <DashboardLayout children={page} />;
