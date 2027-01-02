/**
 * Who may see each page under Reception. RCPTN-ACCESS only shows the Reception menu;
 * every page inside needs one of its own privileges, in the menu and when opened by its address.
 * These are the privileges the pages already need to save anything, so nothing new is granted.
 */
export const RECEPTION_ACCESS = {
    vehicleRegister: ['PKNG-INSPECT', 'PKNG-REGISTER'],  // inspections are submitted here
    parking: ['PKNG-REGISTER'],                         // registering and checking in
    outsideYard: ['PKNG-SENDOUT', 'PKNG-SENDIN'],       // vehicles sent out of the yard
    maintenance: ['MTNC-RECEPTION'],
    reports: ['RPRT-PKNG'],
    trips: ['PKNG-TRIPS'],
    archives: ['PKNG-ARCHIVE'],
}

/** Every privilege that opens at least one page under Reception */
export const ANY_RECEPTION_PAGE : string[] = Object.values(RECEPTION_ACCESS).flat()
