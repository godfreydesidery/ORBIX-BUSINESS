import { JwtHelperService } from "@auth0/angular-jwt";
import { DataService } from "@services/custom/data.service";


import { AuthService } from "src/app/auth.service";
import { RECEPTION_ACCESS, ANY_RECEPTION_PAGE } from "@data/reception_access";

// Declared before menuItems, which calls grant() while this module loads
let cachedAccessToken: string = '';
let cachedDecodedToken: any = null;

export const menuItems = [
    /*{
        title: 'Dashboard',
        routerLink: 'dashboard',
        icon: 'fa-home',
        selected: false,
        expanded: false,
        order: 0
    },
    {
        title: 'Charts',
        routerLink: 'charts',
        icon: 'fa-bar-chart',
        selected: false,
        expanded: false,
        order: 200
    },
    {
        title: 'UI Features',
        routerLink: 'ui',
        icon: 'fa-laptop',
        selected: false,
        expanded: false,
        order: 300,
        subMenu: [
            {
                title: 'Buttons',
                routerLink: 'ui/buttons'
            },
            {
                title: 'Cards',
                routerLink: 'ui/cards'
            },
            {
                title: 'Components',
                routerLink: 'ui/components'
            },
            {
                title: 'Icons',
                routerLink: 'ui/icons'
            },
            {
                title: 'Grid',
                routerLink: 'ui/grid'
            },
            {
                title: 'List Group',
                routerLink: 'ui/list-group'
            },
            {
                title: 'Media Objects',
                routerLink: 'ui/media-objects'
            },
            {
                title: 'Tabs & Accordions',
                routerLink: 'ui/tabs-accordions'
            },
            {
                title: 'Typography',
                routerLink: 'ui/typography'
            }
        ]
    },
    {
        title: 'Tools',
        routerLink: 'tools',
        icon: 'fa-wrench',
        selected: false,
        expanded: false,
        order: 550,
        subMenu: [
            {
                title: 'Drag & Drop',
                routerLink: 'tools/drag-drop'
            },
            {
                title: 'Resizable',
                routerLink: 'tools/resizable'
            },
            {
                title: 'Toastr',
                routerLink: 'tools/toaster'
            }
        ]
    },
    {
        title: 'Mail',
        routerLink: 'mail/mail-list/inbox',
        icon: 'fa-envelope-o',
        selected: false,
        expanded: false,
        order: 330
    },
    {
        title: 'Calendar',
        routerLink: 'calendar',
        icon: 'fa-calendar',
        selected: false,
        expanded: false,
        order: 350
    },
    {
        title: 'Form Elements',
        routerLink: 'form-elements',
        icon: 'fa-pencil-square-o',
        selected: false,
        expanded: false,
        order: 400,
        subMenu: [
            {
                title: 'Form Inputs',
                routerLink: 'form-elements/inputs'
            },
            {
                title: 'Form Layouts',
                routerLink: 'form-elements/layouts'
            },
            {
                title: 'Form Validations',
                routerLink: 'form-elements/validations'
            },
            {
                title: 'Form Wizard',
                routerLink: 'form-elements/wizard'
            }
        ]
    },
    {
        title: 'Tables',
        routerLink: 'tables',
        icon: 'fa-table',
        selected: false,
        expanded: false,
        order: 500,
        subMenu: [
            {
                title: 'Basic Tables',
                routerLink: 'tables/basic-tables'
            },
            {
                title: 'Dynamic Tables',
                routerLink: 'tables/dynamic-tables'
            }
        ]
    },
    {
        title: 'Editors',
        routerLink: 'editors',
        icon: 'fa-pencil',
        selected: false,
        expanded: false,
        order: 550,
        subMenu: [
            {
                title: 'Ckeditor',
                routerLink: 'editors/ckeditor'
            }
        ]
    },
    {
        title: 'Maps',
        routerLink: 'maps',
        icon: 'fa-globe',
        selected: false,
        expanded: false,
        order: 600,
        subMenu: [
            {
                title: 'Vector Maps',
                routerLink: 'maps/vectormaps'
            },
            {
                title: 'Google Maps',
                routerLink: 'maps/googlemaps'
            },
            {
                title: 'Leaflet Maps',
                routerLink: 'maps/leafletmaps'
            }
        ]
    },
    {
        title: 'Pages',
        routerLink: ' ',
        icon: 'fa-file-o',
        selected: false,
        expanded: false,
        order: 650,
        subMenu: [
            {
                title: 'Login',
                routerLink: '/login'
            },
            {
                title: 'Register',
                routerLink: '/register'
            },
            {
                title: 'Blank Page',
                routerLink: 'blank'
            },
            {
                title: 'Error Page',
                routerLink: '/pagenotfound'
            }
        ]
    },
    {
        title: 'Profile',
        routerLink: 'profile',
        icon: 'fa-file-o',
        selected: false,
        expanded: false,
        subMenu: [
            {
                title: 'Projects',
                routerLink: 'profile/projects'
            },
            {
                title: 'User Info',
                routerLink: 'profile/user-info'
            }
        ]
    },
    {
        title: 'Menu Level 1',
        icon: 'fa-ellipsis-h',
        selected: false,
        expanded: false,
        order: 700,
        subMenu: [
            {
                title: 'Menu Level 1.1',
                url: '#',
                disabled: true,
                selected: false,
                expanded: false
            },
            {
                title: 'Menu Level 1.2',
                url: '#',
                subMenu: [{
                    title: 'Menu Level 1.2.1',
                    url: '#',
                    disabled: true,
                    selected: false,
                    expanded: false
                }]
            }
        ]
    },
    {
        title: 'External Link',
        url: 'http://themeseason.com',
        icon: 'fa-external-link',
        selected: false,
        expanded: false,
        order: 800,
        target: '_blank'
    },*/
    {
        title: 'Dashboard',
        routerLink: 'dashboard',
        icon: 'fa-home',
        selected: false,
        expanded: false,
        show: true,
        order: 0,
    },
    {
        title: 'Reception',
        routerLink: ' ',
        icon: 'fa-keyboard-o',
        selected: false,
        expanded: false,
        // The menu shows only when at least one page inside it may be opened
        show: grant(['RCPTN-ACCESS']) && grant(ANY_RECEPTION_PAGE),
        order: 100,
        subMenu: [
            {
                title: 'Vehicle Register',
                show: grant(RECEPTION_ACCESS.vehicleRegister),
                routerLink: '/app/parking-management/vehicle-register'
            },
            {
                title: 'Parking',
                show: grant(RECEPTION_ACCESS.parking),
                routerLink: '/app/parking-management/parking'
            },
            {
                title: 'Vehicle Outside Yard',
                show: grant(RECEPTION_ACCESS.outsideYard),
                routerLink: '/app/parking-management/outside-yard'
            },
            {
                // Reception runs the maintenance job: opens it, closes the job card and sends the bill to the cashier
                title: 'Maintenance',
                show: grant(RECEPTION_ACCESS.maintenance),
                routerLink: '/app/maintenance-management/reception-maintenance'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-PKNG']),
                subMenu: [
                    {
                        title: 'Vehicle Registration',
                        show: grant(['RPRT-PKNG']),
                        routerLink: '/app/management/vehicle-registration-report'
                    }
                ],
            },
            {
                // A direct entry, not under Reports: the menu applies "show" only one level down
                title: 'Vehicle Trips Report',
                show: grant(RECEPTION_ACCESS.trips),
                routerLink: '/app/parking-management/reports/vehicle-trip-report'
            },
            {
                title: 'Archives',
                show: grant(RECEPTION_ACCESS.archives),
                routerLink: '/app/parking-management/reports/vehicle-removed-report'
            },
        ]
    },
    /*{
        title: 'Identity and Access',
        routerLink: '',
        icon: 'fa-user-circle-o',
        selected: false,
        expanded: false,
        order: 100,
        subMenu: [
            {
                title: 'User',
                routerLink: '/app/identity-and-access/user'
            },
            {
                title: 'Role',
                routerLink: '/app/identity-and-access/role'
            },
            {
                title: 'Role Access',
                routerLink: '/app/identity-and-access/role-access'
            }
        ]
    },
    {
        title: 'Administration',
        routerLink: ' ',
        icon: 'fa-bank',
        selected: false,
        expanded: false,
        order: 200,
        subMenu: [
            {
                title: 'Company',
                routerLink: '/app/admin-unit/company'
            },
            {
                title: 'Branch',
                routerLink: '/app/admin-unit/branch'
            },
            {
                title: 'Department',
                routerLink: '/app/admin-unit/department'
            },
            {
                title: 'Warehouse',
                routerLink: '/app/admin-unit/warehouse'
            },
            {
                title: 'Shop',
                routerLink: '/app/admin-unit/shop'
            },
            {
                title: 'Shop-Till',
                routerLink: '/app/admin-unit/shop-till'
            },
        ]
    },*/

    {
        title: 'Finance',
        routerLink: ' ',
        icon: 'fa-money',
        selected: false,
        expanded: false,
        show: grant(['FINC-ACCESS']),
        order: 100,
        subMenu: [
            {
                title: 'Parking Billing',
                show: grant(['FINCPKNG-ACCESS']),
                routerLink: '/app/accounts-and-finance/parking-billing'
            },
            {
                title: 'Parking Discounts',
                show: grant(['FINCDISC-ACCESS', 'PKNGDISC-ACCESS']),
                routerLink: '/app/accounts-and-finance/parking-discounts'
            },
            {
                title: 'Release Vehicles',
                show: grant(['FINCPKNG-ACCESS']),
                routerLink: '/app/accounts-and-finance/release-vehicle-equipment'
            },
            {
                title: 'Storage Billing',
                show: grant(['FINCSTRG-ACCESS']),
                routerLink: '/app/accounts-and-finance/storage-billing'
            },
            {
                title: 'Bond Billing',
                show: grant(['FINCBND-ACCESS']),
                routerLink: '/app/accounts-and-finance/bond-billing'
            },
            {
                title: 'Storage Discounts',
                show: grant(['FINCDISC-ACCESS', 'STRGDISC-ACCESS']),
                routerLink: '/app/accounts-and-finance/storage-discounts'
            },
            {
                title: 'Bond Discounts',
                show: grant(['BNDDISC-ACCESS']),
                routerLink: '/app/accounts-and-finance/bond-discounts'
            },
            {
                title: 'Maintenance Billing',
                show: grant(['FINCMTNC-ACCESS']),
                routerLink: '/app/accounts-and-finance/maintenance-billing'
            },
            {
                title: 'Weigh Billing',
                show: grant(['FINCWEGH-ACCESS']),
                routerLink: '/app/accounts-and-finance/weigh-billing'
            },
            {
                title: 'Workshop Billing',
                show: grant(['FINCSERVBAY-ACCESS']),
                routerLink: '/app/accounts-and-finance/service-bay-billing'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-FINC', 'RPRT-MTNC']),
                subMenu: [
                    {
                        title: 'Parking Collections',
                        show: grant(['RPRT-FINC']),
                        routerLink: '/app/management/cashier-collections'
                    },
                    {
                        title: 'Warehouse Collection',
                        show: grant(['RPRT-FINC']),
                        routerLink: '/app/storage-management/cash-collections'
                    },
                    {
                        title: 'Weight Collection',
                        show: grant(['RPRT-FINC']),
                        routerLink: '/app/fleet-management/cash-collections'
                    },
                    {
                        title: 'Workshop Collection',
                        show: grant(['RPRT-FINC']),
                        routerLink: '/app/workshop-management/cash-collections'
                    },
                    {
                        title: 'Maintenance Collection',
                        show: grant(['RPRT-MTNC']) && grant(['CASH-MTNC']),
                        routerLink: '/app/maintenance-management/cash-collections'
                    },
                    {
                        title: 'Assessment Report',
                        show: grant(['RPRT-MTNC']),
                        routerLink: '/app/maintenance-management/assessment-report'
                    }
                ]
            }
        ]
    },

    {
        title: 'Shop',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['SHOP-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'Select Shop',
                show: true,
                routerLink: '/app/mechandizing/select-shop'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-SALES']),
                subMenu: [
                    {
                        title: 'Sales Listing Report',
                        show: grant(['RPRT-SALES']),
                        routerLink: '/app/mechandizing/sales-listing-report'
                    },
                    
                    {
                        title: 'Fast Moving Products',
                        show: grant(['RPRT-SALES']),
                        routerLink: '/app/mechandizing/fast-moving-products-report'
                    },
                ]
            },

        ]
    },
    {
        title: 'Restaurant',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['RESTAURANT-ACCESS']),
        order: 400,
        subMenu: [
            {
                title: 'Select Restaurant',
                show: true,
                routerLink: '/app/mechandizing/select-restaurant'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-SALES']),
                subMenu: [
                    // {
                    //     title: 'Sales Listing Report',
                    //     routerLink: '/app/mechandizing/sales-listing-report'
                    // },
                    {
                        title: 'Fast Moving Meals',
                        show: grant(['RPRT-SALES']),
                        routerLink: '/app/mechandizing/fast-moving-dineables-report'
                    },
                    {
                        title: 'Restaurant Sales Report',
                        show: grant(['RPRT-SALES']),
                        routerLink: '/app/mechandizing/restaurant-sales-listing-report'
                    },
                ]
            },

        ]
    },
    {
        title: 'Warehouse',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['WRHOUSE-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'Select Warehouse',
                show: true,
                routerLink: '/app/storage-management/select-warehouse'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-FINC', 'RPRT-STORES']),
                subMenu: [
                    {
                        title: 'Collection Report',
                        show: grant(['RPRT-FINC']),
                        routerLink: '/app/storage-management/cash-collections'
                    },
                    {
                        title: 'Storage Report',
                        show: grant(['RPRT-STORES']),
                        routerLink: '/app/storage-management/storage-report'
                    }
                ]
            },
        ]
    },
    {
        title: 'Bond Parking',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['BNDZN-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'Select Bond Zone',
                show: true,
                routerLink: '/app/bond-management/select-bond-zone'
            },
            // {
            //     title: 'Reports',
            //     url: '#',
            //     show: true,
            //     subMenu: [
            //         {
            //             title: 'Collection Report',
            //             routerLink: '/app/storage-management/cash-collections'
            //         },
            //         {
            //             title: 'Bond Report',
            //             routerLink: '/app/storage-management/storage-report'
            //         }
            //     ]
            // },
        ]
    },
    {
        title: 'Workshop',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['SERVBAY-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'Select Workshop',
                show: true,
                routerLink: '/app/service-bay/select-workshop'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-FINC']),
                subMenu: [
                    {
                        title: 'Workshop Collection',
                        show: grant(['RPRT-FINC']),
                        routerLink: '/app/workshop-management/cash-collections'
                    }
                ]
            }
        ]
    },
    {
        title: 'Maintenance Mngmt',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['MTNC-ACCESS']),
        //show : true,
        order: 700,
        subMenu: [
            {
                title: 'Maintenance',
                url: '#',
                show: true,
                routerLink: '/app/maintenance-management/maintenance'
            },
            {
                title: 'Verify',
                url: '#',
                show: true,
                routerLink: '/app/maintenance-management/maintenance-verify'
            },
            {
                title: 'Maintenance Collection',
                show: grant(['RPRT-MTNC']) && grant(['CASH-MTNC']),
                routerLink: '/app/maintenance-management/cash-collections'
            },
            {
                title: 'Assessment Report',
                show: grant(['RPRT-MTNC']),
                routerLink: '/app/maintenance-management/assessment-report'
            },

        ]
    },

    {
        title: 'Fleet Operations',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['WEGH-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'Weigh Bridge',
                url: '#',
                show: true,
                routerLink: '/app/fleet-operations/weighbridge'
            },
            // { 
            //     title: 'Verify',
            //     url: '#',
            //     show : true,
            //     routerLink: '/app/maintenance-management/maintenance-verify'
            // }, 

        ]
    },

    {
        title: 'Technician',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['TCHN-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'My Jobs',
                url: '#',
                show: true,
                routerLink: '/app/workshop/my-jobs'
            },
            {
                title: 'Verified Jobs',
                url: '#',
                show: true,
                routerLink: '/app/workshop/my-closed-jobs'
            },
        ]
    },


    {
        title: 'Procurement',
        routerLink: ' ',
        icon: 'fa-money',
        selected: false,
        expanded: false,
        show: grant(['PRCMT-ACCESS']),
        order: 100,
        subMenu: [
            {
                title: 'Suppliers',
                show: true,
                routerLink: '/app/procurement/suppliers'
            },
            // {
            //     title: 'Supplier Product List',
            //     routerLink: '/app/procurement/supplier-product-list'
            // },
            {
                title: 'Supplier Product List',
                show: true,
                routerLink: '/app/procurement/supplier-price-list'
            },
            {
                title: 'Local Purchase Order',
                show: true,
                routerLink: '/app/procurement/lpo'
            },
            {
                title: 'Goods Received Note',
                show: true,
                routerLink: '/app/procurement/grn'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-PRCMT']),
                subMenu: [
                    {
                        title: 'Local Purchase Order',
                        show: grant(['RPRT-PRCMT']),
                        routerLink: '/app/procurement/reports/lpo-report'
                    },
                    {
                        title: 'Goods Received Note',
                        show: grant(['RPRT-PRCMT']),
                        routerLink: '/app/procurement/reports/grn-report'
                    },
                ]
            },
            // {
            //     title: 'BLO',
            //     routerLink: '/app/blank'
            // },
            // {
            //     title: 'GRN',
            //     routerLink: '/app/blank'
            // }
        ]
    },
    {
        title: 'Management',
        routerLink: ' ',
        icon: 'fa-money',
        selected: false,
        expanded: false,
        show: grant(['MNGNT-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'Management Board',
                show: true,
                routerLink: '/app/management/management-board'
            },
            {
                title: 'Cash Collections',
                // Each tab needs its CASH-* privilege; without any there is nothing to show
                show: grant(['CASH-PKNG', 'CASH-MTNC', 'CASH-STRG', 'CASH-BOND', 'CASH-WEGH', 'CASH-WKSHP', 'CASH-RSTRNT', 'CASH-SALES', 'CASH-OTHER']),
                routerLink: '/app/management/cash-collections'
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-PKNG', 'RPRT-SALES', 'RPRT-MNGNT', 'RPRT-STORES', 'PKNG-TRIPS']),
                subMenu: [
                    {
                        title: 'Vehicle Registration',
                        show: grant(['RPRT-PKNG']),
                        routerLink: '/app/management/vehicle-registration-report'
                    },
                    {
                        title: 'Vehicle Parking',
                        show: grant(['RPRT-PKNG']),
                        routerLink: '/app/parking-management/reports/parking-report'
                    },
                    {
                        title: 'Sales Listing Report',
                        show: grant(['RPRT-SALES']),
                        routerLink: '/app/mechandizing/sales-listing-report'
                    },
                    {
                        title: 'Fast Moving Products',
                        show: grant(['RPRT-SALES']),
                        routerLink: '/app/mechandizing/fast-moving-products-report'
                    },
                    {
                        title: 'Revenue Report',
                        show: grant(['RPRT-MNGNT']),
                        routerLink: '/app/blank'
                    },
                    {
                        title: 'Sales report',
                        show: grant(['RPRT-MNGNT']),
                        routerLink: '/app/blank'
                    },
                    {
                        title: 'Invoice Report',
                        show: grant(['RPRT-MNGNT']),
                        routerLink: '/app/blank'
                    },
                    {
                        title: 'Restaurant Report',
                        show: grant(['RPRT-SALES']),
                        routerLink: '/app/mechandizing/restaurant-sales-listing-report'
                    },
                    {
                        title: 'Goods Archive Report',
                        show: grant(['RPRT-STORES']),
                        routerLink: '/app/storage-management/goods-removed-report'
                    },
                    {
                        title: 'Storage Report',
                        show: grant(['RPRT-STORES']),
                        routerLink: '/app/storage-management/storage-report'
                    },
                    {
                        title: 'Vehicle Archive Report',
                        show: grant(['RPRT-PKNG']),
                        routerLink: '/app/parking-management/reports/vehicle-removed-report'
                    },
                    {
                        title: 'Vehicle Trips Report',
                        show: grant(['PKNG-TRIPS']),
                        routerLink: '/app/parking-management/reports/vehicle-trip-report'
                    }
                ]
            }
        ]
    },
    // {
    //     title: 'Inventory',
    //     routerLink: ' ',
    //     icon: 'fa-money',
    //     selected: false,
    //     expanded: false,
    //     show : true,//grant(['MNGNT-ACCESS']),
    //     order: 700,
    //     subMenu: [
    //         {
    //             title: 'Product',
    //             routerLink: '/app/inventory/product'
    //         },
    //         {
    //             title: 'UOM',
    //             routerLink: '/app/inventory/uom'
    //         },

    //         // {
    //         //     title: 'Reports',
    //         //     url: '#',
    //         //     subMenu: [
    //         //         {
    //         //             title: 'Vehicle Registration',
    //         //             routerLink: '/app/management/vehicle-registration-report'
    //         //         },                    
    //         //         {
    //         //             title: 'Vehicle Parking',
    //         //             routerLink: '/app/parking-management/reports/parking-report'
    //         //         },                    
    //         //         {
    //         //             title: 'Revenue Report',
    //         //             routerLink: '/app/blank'
    //         //         },
    //         //         {
    //         //             title: 'Sales report',
    //         //             routerLink: '/app/blank'
    //         //         },
    //         //         {
    //         //             title: 'Invoice Report',
    //         //             routerLink: '/app/blank'
    //         //         }
    //         //     ]
    //         // }
    //     ]
    // },
    {
        title: 'Audit',
        icon: 'fa-history',
        selected: false,
        expanded: false,
        show: grant(['AUDIT-ACCESS', 'AUDIT-READ', 'AUDIT-UPDATE']),
        order: 710,
        subMenu: [
            {
                title: 'Audit Log',
                show: true,
                routerLink: '/app/identity-and-access/audit-log'
            },
            {
                title: 'Login History',
                show: true,
                routerLink: '/app/identity-and-access/login-history'
            }
        ]
    },
    {
        title: 'Admin',
        icon: 'fa-cogs',
        selected: false,
        expanded: false,
        show: grant(['ADMIN-ACCESS']),
        order: 700,
        subMenu: [
            {
                title: 'Identity and Access',
                url: '#',
                show: true,
                subMenu: [
                    {
                        title: 'User',
                        routerLink: '/app/identity-and-access/user'
                    },
                    {
                        title: 'Role',
                        routerLink: '/app/identity-and-access/role'
                    },
                    {
                        title: 'Role Access',
                        routerLink: '/app/identity-and-access/role-access'
                    }
                ]
            },
            {
                title: 'Admin Units',
                url: '#',
                show: true,
                subMenu: [
                    {
                        title: 'Company',
                        routerLink: '/app/admin-unit/company'
                    },
                    {
                        title: 'Branch',
                        routerLink: '/app/admin-unit/branch'
                    },
                    {
                        title: 'Shop',
                        routerLink: '/app/admin-unit/shop'
                    },
                    {
                        title: 'Currency Conv',
                        routerLink: '/app/admin-unit/currency-conversion'
                    },
                    {
                        title: 'Workshop',
                        routerLink: '/app/admin-unit/workshop'
                    },
                    {
                        title: 'Restaurant',
                        routerLink: '/app/admin-unit/restaurant'
                    },
                    /*  
                    {
                         title: 'Department',
                         routerLink: '/app/admin-unit/department'
                     },
                    {
                         title: 'Warehouse',
                         routerLink: '/app/admin-unit/warehouse'
                     },
                     {
                         title: 'Shop',
                         routerLink: '/app/admin-unit/shop'
                     },
                     {
                         title: 'Shop-Till',
                         routerLink: '/app/admin-unit/shop-till'
                     },*/
                ]
            },
            {
                title: 'Parking Management',
                url: '#',
                show: true,
                subMenu: [
                    {
                        title: 'Parking Zone',
                        routerLink: '/app/parking-management/parking-zone'
                    },
                    {
                        title: 'Vehicle Type',
                        routerLink: '/app/parking-management/vehicle-and-equipment-type'
                    },
                    // {
                    //     title: 'Pricing Plan',
                    //     routerLink: '/app/blank'
                    // },
                ]
            },
            {
                title: 'Storage Management',
                url: '#',
                show: true,
                subMenu: [
                    {
                        title: 'Warehouse',
                        routerLink: '/app/storage-management/warehouse'
                    },
                    {
                        title: 'Good Types',
                        routerLink: '/app/storage-management/good-type'
                    },                
                ]
            },
            {
                title: 'Bond Management',
                url: '#',
                show: true,
                subMenu: [
                    {
                        title: 'Bond Zone',
                        routerLink: '/app/bond-management/bond-zone'
                    },
                    {
                        title: 'Bond Item Types',
                        routerLink: '/app/bond-management/bond-item-type'
                    },                
                ]
            },
            {
                title: 'Maintenance Management',
                url: '#',
                show: true,
                subMenu: [
                    {
                        title: 'Issue Type',
                        url: '#',
                        show: true,
                        routerLink: '/app/maintenance-management/maintenance-issue-type'
                    },
                    {
                        title: 'Service Specialist',
                        url: '#',
                        show: true,
                        routerLink: '/app/maintenance-management/service-specialist'
                    },
                ]
            },



            {
                title: 'Inventory',
                routerLink: ' ',
                icon: 'fa-money',
                selected: false,
                expanded: false,
                show: true,//grant(['MNGNT-ACCESS']),
                order: 700,
                subMenu: [
                    {
                        title: 'Product',
                        show: true,
                        routerLink: '/app/inventory/product'
                    },
                    {
                        title: 'Service',
                        show: true,
                        routerLink: '/app/inventory/service'
                    },
                    {
                        title: 'Dineable',
                        show: true,
                        routerLink: '/app/inventory/dineable'
                    },
                    {
                        title: 'UOM',
                        show: true,
                        routerLink: '/app/inventory/uom'
                    },

                    // {
                    //     title: 'Reports',
                    //     url: '#',
                    //     subMenu: [
                    //         {
                    //             title: 'Vehicle Registration',
                    //             routerLink: '/app/management/vehicle-registration-report'
                    //         },                    
                    //         {
                    //             title: 'Vehicle Parking',
                    //             routerLink: '/app/parking-management/reports/parking-report'
                    //         },                    
                    //         {
                    //             title: 'Revenue Report',
                    //             routerLink: '/app/blank'
                    //         },
                    //         {
                    //             title: 'Sales report',
                    //             routerLink: '/app/blank'
                    //         },
                    //         {
                    //             title: 'Invoice Report',
                    //             routerLink: '/app/blank'
                    //         }
                    //     ]
                    // }
                ]
            },
            {
                title: 'Reports',
                url: '#',
                show: grant(['RPRT-PKNG']),
                subMenu: [
                    {
                        title: 'Vehicle Parking Report',
                        show: grant(['RPRT-PKNG']),
                        routerLink: '/app/parking-management/reports/parking-report'
                    },
                ]
            }
        ]
    },
    // {
    //     title: 'System Settings',
    //     routerLink: ' ',
    //     icon: 'fa-wrench',
    //     selected: false,
    //     expanded: false,
    //     show : true,
    //     order: 100,
    //     subMenu: [
    //         {
    //             title: 'System Profile',
    //             routerLink: '/app/system/system-profile'
    //         },
    //     ]
    // },
];

// export function grant(privilege: string[]): boolean {
//     /** Allow user to perform an action if the user has that privilege */
//     let granted: boolean = false;
//     privilege.forEach(element => {
//         console.log(element)


//         var granted : boolean = false
//         let currentUser : {
//         username : string, 
//         access_token : string, 
//         refresh_token : string
//         } = JSON.parse(localStorage.getItem('current-user')!)
//         var privs : {
//             privileges : string[]
//             } = (new JwtHelperService()).decodeToken(currentUser.access_token)! 
//             console.log(privs)

//         for(let i = 0; i < privs.privileges.length; i++){
//             if(privs.privileges[i] === element){
//                 return true
//             }
//         }
//         return granted
//     })
//     return granted
// }




// The token is decoded only when it changes, instead of on every grant() call
function decodeAccessToken(accessToken: string): any {
    if (cachedDecodedToken === null || cachedAccessToken !== accessToken) {
        cachedDecodedToken = new JwtHelperService().decodeToken(accessToken);
        cachedAccessToken = accessToken;
    }
    return cachedDecodedToken;
}

export function grant(privileges: string[]): boolean {
    /** Allow user to perform an action if the user has that privilege */

    const currentUser = JSON.parse(localStorage.getItem('current-user')!);
    if (!currentUser || !currentUser.access_token) {
        console.error('No valid user or access token found.');
        return false;
    }

    const decodedToken = decodeAccessToken(currentUser.access_token);
    if (!decodedToken || !decodedToken.privileges) {
        console.error('No privileges found in the token.');
        return false;
    }

    const userPrivileges = decodedToken.privileges as string[];

    // Check if any of the required privileges exist in the user's privileges
    return privileges.some(privilege => userPrivileges.includes(privilege));
}






