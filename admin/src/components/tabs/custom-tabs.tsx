import { Box, Container, Tab, Tabs } from '@mui/material';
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

interface CustomTabsProps {
  tabs: TabItem[];
  currentTab: number;
  onTabChange: (event: React.SyntheticEvent, newValue: number) => void;
  containerProps?: {
    maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    fullHeight?: boolean;
    sx?: object;
  };
  tabsProps?: {
    orientation?: 'horizontal' | 'vertical';
    sx?: object;
  };
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`custom-tabpanel-${index}`}
      aria-labelledby={`custom-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 2 }}>{children}</Box>}
    </div>
  );
}

function a11yProps(index: number) {
  return {
    id: `custom-tab-${index}`,
    'aria-controls': `custom-tabpanel-${index}`,
  };
}

export default function CustomTabs({
  tabs,
  currentTab,
  onTabChange,
  containerProps = {},
  tabsProps = {},
}: CustomTabsProps) {
  const { maxWidth = 'xl', fullHeight = true, sx: containerSx = {} } = containerProps;

  const { orientation = 'horizontal', sx: tabsSx = {} } = tabsProps;

  return (
    <Container
      maxWidth={maxWidth}
      component="main"
      sx={{
        ...(fullHeight && {
          height: 'calc(100vh - 92px)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }),
        ...containerSx,
      }}
    >
      <Box
        sx={{
          borderBottom: orientation === 'horizontal' ? 1 : 0,
          borderRight: orientation === 'vertical' ? 1 : 0,
          borderColor: 'divider',
          ml: orientation === 'horizontal' ? 4 : 0,
          ...tabsSx,
        }}
      >
        <Tabs
          value={currentTab}
          onChange={onTabChange}
          aria-label="custom tabs"
          orientation={orientation}
        >
          {tabs.map((tab) => (
            <Tab key={tab.value} label={tab.label} {...a11yProps(tab.value)} />
          ))}
        </Tabs>
      </Box>

      <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
        {tabs.map((tab) => (
          <CustomTabPanel key={tab.value} value={currentTab} index={tab.value}>
            {tab.component}
          </CustomTabPanel>
        ))}
      </Box>
    </Container>
  );
}
