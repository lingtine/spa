import { alpha, Box, styled, Tab, Tabs } from '@mui/material';
import type { ReactNode } from 'react';

interface TabPanelProps {
  children: ReactNode;
  value: number;
  index: number;
  [key: string]: any;
}

interface TabItem {
  value: number;
  label: string;
  component: ReactNode;
}

interface CustomTabsBoxProps {
  tabs: TabItem[];
  currentTab: number;
  onTabChange: (event: React.SyntheticEvent, newValue: number) => void;
  tabsProps?: {
    orientation?: 'horizontal' | 'vertical';
    sx?: object;
  };
}

// Updated styled components
const StyledBox = styled(Box)(({ theme }) => ({
  // Style cho toàn bộ Tab và bọc zone lớn tất cả tab và nội dung con
  //   padding: theme.spacing(2),
  //   border: `1px solid ${theme.palette.divider}`, // Reduced border width
  //   borderRadius: theme.shape.borderRadius,
  //   backgroundColor: theme.palette.background.paper,
  //   boxShadow: '0 1px 3px rgba(0,0,0,0.08)', // Lighter shadow
}));

const StyledTabs = styled(Tabs)(({ theme }) => ({
  paddingLeft: theme.spacing(2),
  minHeight: 32, // ↓ còn 36 px (hoặc 32 / 40 tùy ý)
  height: 28, // đảm bảo không co giãn
  padding: theme.spacing(0.5, 2),
  lineHeight: 1.2,
  '& .MuiTabs-flexContainer': {
    gap: theme.spacing(1), // Reduced gap
  },
  // Hide scroll buttons when not needed
  '& .MuiTabs-scrollButtons': {
    '&.Mui-disabled': {
      opacity: 0,
    },
  },
}));

const StyledTab = styled(Tab)(({ theme }) => ({
  padding: theme.spacing(1, 2), // Reduced padding
  marginLeft: '18px',
  border: `1px solid ${theme.palette.divider}`, // Reduced border width
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.background.paper,
  color: theme.palette.text.primary,
  fontWeight: 500, // Slightly reduced weight
  textTransform: 'none',
  transition: 'all 0.1s ease-in-out', // Faster, smoother transition

  '&:hover': {
    backgroundColor: alpha(theme.palette.primary.main, 0.08),
    transform: 'translateY(4px)',
    boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
    color: theme.palette.primary.main,
  },

  '&.Mui-selected': {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    // textTransform: 'uppercase',
    transform: 'translateY(1px)', // Reduced press effect
    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.15)',
    border: `1px solid ${theme.palette.primary.main}`,
    '&:hover': {
      backgroundColor: theme.palette.primary.dark,
      transform: 'translateY(1px)',
    },
  },
}));

const TabPanel = styled(Box)(({ theme }) => ({
  // padding: theme.spacing(0.5), // Reduced padding
  backgroundColor: theme.palette.background.paper,
  // borderRadius: theme.shape.borderRadius,
  // boxShadow: '0 1px 3px rgba(0,0,0,0.08)', // Lighter shadow
  marginTop: '4px',
  height: 'calc(100vh - 132px)',
  background: 'transparent',
}));

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <Box
      role="tabpanel"
      hidden={value !== index}
      id={`custom-box-tabpanel-${index}`}
      aria-labelledby={`custom-box-tab-${index}`}
      {...other}
    >
      {value === index && <TabPanel>{children}</TabPanel>}
    </Box>
  );
}

function a11yProps(index: number) {
  return {
    id: `custom-box-tab-${index}`,
    'aria-controls': `custom-box-tabpanel-${index}`,
  };
}

export default function CustomTabsBox({
  tabs,
  currentTab,
  onTabChange,
  tabsProps = {},
}: CustomTabsBoxProps) {
  const { orientation = 'horizontal', sx: tabsSx = {} } = tabsProps;

  return (
    <StyledBox>
      <StyledTabs
        value={currentTab}
        onChange={onTabChange}
        aria-label="custom box tabs"
        orientation={orientation}
        variant="scrollable"
        scrollButtons={false}
        allowScrollButtonsMobile={false}
        sx={{
          ...tabsSx,
          '& .MuiTabs-scroller': {
            overflow: 'hidden !important',
          },
          '& .MuiTabs-indicator': {
            display: 'none',
          },
          height: '48px',
        }}
      >
        {tabs.map((tab) => (
          <StyledTab key={tab.value} label={tab.label} {...a11yProps(tab.value)} disableRipple />
        ))}
      </StyledTabs>

      <Box sx={{ mt: 0, flex: 1, width: '100%' }}>
        {tabs.map((tab) => (
          <CustomTabPanel key={tab.value} value={currentTab} index={tab.value}>
            {tab.component}
          </CustomTabPanel>
        ))}
      </Box>
    </StyledBox>
  );
}
