import {AccountConsent} from '@/components/auth/AccountConsent';
export const dynamic='force-dynamic';
export default function Page({searchParams}:{searchParams:{error?:string}}){return <AccountConsent mobile error={searchParams.error?.slice(0,200)}/>;}
