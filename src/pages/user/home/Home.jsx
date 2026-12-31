import React, { useEffect, useState } from 'react'
import './home.scss'
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FaStore } from "react-icons/fa";
import ProfileCard from '../../../components/user/profile-card/ProfileCard';
import WorkDetails from '../../../components/user/semi-work-details/WorkDetails';
import TTController from '../../../assets/images/app-icons/TT Controller.jpg'
import Finance from '../../../assets/images/app-icons/Finance.jpg'
import ControlNex from '../../../assets/images/app-icons/ControlNex.jpg'
import PRService from '../../../assets/images/app-icons/Purifier Service.jpg'
import PRAdmin from '../../../assets/images/app-icons/Purifier Admin.jpg'
import Vessel from '../../../assets/images/app-icons/Vessel.jpg'
import VesselAdmin from '../../../assets/images/app-icons/Vessel Admin.jpg'
import Service from '../../../assets/images/app-icons/Service.jpg'
import ServiceAdmin from '../../../assets/images/app-icons/Service Admin.jpg'
import Lead from '../../../assets/images/app-icons/SL Lead.jpg'
import Enquiry from '../../../assets/images/app-icons/SL Enquiry.jpg'
import Install from '../../../assets/images/app-icons/SL Install.jpg'
import SLController from '../../../assets/images/app-icons/SL Controller.jpg'
import Warehouse from '../../../assets/images/app-icons/Warehouse.jpg'
import Alliance from '../../../components/common/icon/Alliance';
import AnniversaryCelebration from '../../../components/user/anniversary/AnniversaryCelebration';
import { isAnniversaryVisible } from '../../../components/user/anniversary/anniversaryUtils';
import { TbAlertTriangle, TbChevronRight } from 'react-icons/tb';


function Home({ setPageHead }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useSelector((state) => state.userAuth)
  const navigate = useNavigate()
  const [isAnniversaryActive, setIsAnniversaryActive] = useState(() => isAnniversaryVisible())

  useEffect(() => {
    if (!searchParams.get('page')) {
      setSearchParams(`page=home`)
    }
    setPageHead(() => ({ title: null }))

    // eslint-disable-next-line
  }, [])




  return (
    <div className={`home-page${isAnniversaryActive ? ' anniversary-active' : ''}`}>
      <AnniversaryCelebration onActiveChange={setIsAnniversaryActive} />
      <div className="profile-section">
        <ProfileCard />
      </div>
      <div className="work-section">
        <WorkDetails />

        {user?.phone_verification && !user.phone_verification.all_verified && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => navigate('/my-account/profile?page=more#contact_info')}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate('/my-account/profile?page=more#contact_info')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '12px 16px',
              marginTop: '12px',
              borderRadius: '12px',
              border: '1px solid #f59e0b',
              background: 'rgba(245, 158, 11, 0.1)',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <TbAlertTriangle style={{ fontSize: '20px', color: '#d97706', flexShrink: 0 }} />
              <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
                <strong style={{ display: 'block' }}>Phone verification pending</strong>
                <span>Some of your saved mobile numbers are not yet verified on SMS/WhatsApp.</span>
              </div>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 600, color: '#b45309', whiteSpace: 'nowrap' }}>
              Verify <TbChevronRight />
            </span>
          </div>
        )}
      </div>

      <div className="section-two-div">
        {user?.allowed_origins?.[0] && <div className="sub-title-div">
          <h4>App access</h4>
        </div>}
        <div className="section-content">
          {/* Staff Admin */}
          {user?.allowed_origins?.some((access) => access?.slice(0, 4) === 'ttcr') && (<div className="app-item">
            <div className="icon-div" onClick={() => navigate('/admin')}>
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
              <img alt='app-icon' src={TTController} draggable={false} />
            </div>
            <p>TT Controller</p>
          </div>)}

          {(user?.allowed_origins?.includes('Accountant')) && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://accounting.alliancewatersolutions.com?id=${user?.acc_id}`}>
              <img alt='app-icon' src={Finance} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>Finance</p>
          </div>}

          {(user?.allowed_origins?.includes('ControlNex') || user?.allowed_origins?.includes('Customer_Info')) &&
            <div className="app-item">
              <div className="icon-div" onClick={() => window.location.href = `https://controlnex.alliancewatersolutions.com?id=${user?.acc_id}`}>
                <img alt='app-icon' src={ControlNex} draggable={false} />
                <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
              </div>
              <p>ControlNex</p>
            </div>}

          {(user?.allowed_origins?.includes('Sales') || user?.allowed_origins?.includes('SalesPro')
            || user?.allowed_origins?.includes('Installation')) && <div className="app-item">
              <div className="icon-div" style={{ backgroundColor: "#0c1663" }}
                onClick={() => window.location.href = `https://sales.alliancewatersolutions.com?id=${user?.acc_id}`}>
                <FaStore />
              </div>
              <p>Sales App</p>
            </div>}

          {(user?.allowed_origins?.includes('PR_Admin')) && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://purifier.alliancewatersolutions.com/admin?id=${user?.acc_id}`}>
              <img alt='app-icon' src={PRAdmin} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>PR Controller</p>
          </div>}


          {user?.allowed_origins?.some((access) => access?.slice(0, 9) === 'slur_lead') && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://salesV1.alliancewatersolutions.com/lead?page=home`}>
              <img alt='app-icon' src={Lead} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>SL Lead</p>
          </div>}

          {user?.allowed_origins?.some((access) => access?.slice(0, 8) === 'slur_eqr') && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://salesV1.alliancewatersolutions.com/enquiry?page=home`}>
              <img alt='app-icon' src={Enquiry} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>SL Enquiry</p>
          </div>}

          {user?.allowed_origins?.some((access) => access?.slice(0, 12) === 'slur_install') && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://salesV1.alliancewatersolutions.com/installation?page=home`}>
              <img alt='app-icon' src={Install} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>SL Install</p>
          </div>}

          {user?.allowed_origins?.some((access) => access?.slice(0, 9) === 'slur_gdwn') && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://salesV1.alliancewatersolutions.com/warehouse?page=pending`}>
              <img alt='app-icon' src={Warehouse} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>SL Warehouse</p>
          </div>}

          {user?.allowed_origins?.some((access) => access?.slice(0, 4) === 'slcr') && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://salesV1.alliancewatersolutions.com/controller`}>
              <img alt='app-icon' src={SLController} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>SL Controller</p>
          </div>}

          {(user?.allowed_origins?.includes('service_t_write')) && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://service.alliancewatersolutions.com/tech`}>
              <img alt='app-icon' src={Service} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>Service App</p>
          </div>}

          {user?.allowed_origins?.some((access) => access?.slice(0, 9) === 'service_c') && <div className="app-item">
            <div className="icon-div" onClick={() => window.location.href = `https://service.alliancewatersolutions.com/controller/home`}>
              <img alt='app-icon' src={ServiceAdmin} draggable={false} />
              <span >  <Alliance width={'40px'} hight={'40px'} /> </span>
            </div>
            <p>Service <br></br> Controller</p>
          </div>}

        </div>
      </div>

    </div >
  )
}

export default Home