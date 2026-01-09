import React from 'react';
import { Outlet } from 'react-router-dom';
import Navigation from '../components/Navigation';

const AppLayout = () => {
    return (
        <div className="app-container" style={{ paddingBottom: '70px' }}>
            <main className="main-content">
                <Outlet />
            </main>
            <Navigation />
        </div>
    );
};

export default AppLayout;
