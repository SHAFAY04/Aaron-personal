export enum ReportTypeEnum {
  Pulse = 'Pulse',
  Insight = 'Insight',
  Signal = 'Signal',
}

export const REPORT_CONFIG = {
  [ReportTypeEnum.Pulse]: {
    // templatePath: 'dist/templates/pulse-report.html',
    // templatePath: 'dist/templates/insight-report-dummy.html',
    templatePath: 'dist/templates/ir8.html',
    // templatePath: 'dist/templates/insight-report.html',
    title: 'Property Pulse Report',
  },
  [ReportTypeEnum.Insight]: {
    // templatePath: 'dist/templates/insight-report-dummy.html',
    templatePath: 'dist/templates/ir8.html',
    // templatePath: 'dist/templates/insight-report.html',
    title: 'Property Insight Report',
  },
  [ReportTypeEnum.Signal]: {
    // templatePath: 'dist/templates/insight-report-dummy.html',
    templatePath: 'dist/templates/ir8.html',
    // templatePath: 'dist/templates/insight-report.html',
    title: 'Property Signal Report',
  },
};
