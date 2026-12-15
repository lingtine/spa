import { forwardRef } from 'react';

import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import ReactApexChart from 'react-apexcharts';

// ----------------------------------------------------------------------

interface ChartProps {
  series: any[];
  type:
    | 'line'
    | 'area'
    | 'bar'
    | 'pie'
    | 'donut'
    | 'radialBar'
    | 'scatter'
    | 'bubble'
    | 'heatmap'
    | 'treemap'
    | 'boxPlot'
    | 'candlestick'
    | 'radar'
    | 'polarArea'
    | 'rangeBar'
    | 'rangeArea'
    | 'funnel'
    | 'gauge';

  options: any;
  width?: string | number;
  height?: string | number;
}

const Chart = forwardRef<HTMLDivElement, ChartProps>(
  ({ series, type, options, width = '100%', height = 350, ...other }, ref) => {
    const theme = useTheme();

    const chartOptions = {
      ...options,
      chart: {
        ...options.chart,
        toolbar: {
          ...options.chart?.toolbar,
          tools: {
            ...options.chart?.toolbar?.tools,
            download: true,
            selection: true,
            zoom: true,
            zoomin: true,
            zoomout: true,
            pan: true,
            reset: true,
          },
        },
      },
    };

    return (
      <Box ref={ref} {...other}>
        <ReactApexChart
          type={type as any}
          series={series}
          options={chartOptions}
          width={width}
          height={height}
        />
      </Box>
    );
  }
);

Chart.displayName = 'Chart';

export default Chart;
