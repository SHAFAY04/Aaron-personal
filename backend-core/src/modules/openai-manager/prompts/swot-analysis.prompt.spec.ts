import { getPropertySwotAnalysisPrompt } from './swot-analysis.prompt';

describe('getPropertySwotAnalysisPrompt', () => {
  const propertyData = JSON.stringify({
    basicInfo: { propertyType: 'Single Family', yearBuilt: '1998' },
    location: { address: '123 Main St' },
  });

  it('should return system + user messages', () => {
    const msgs = getPropertySwotAnalysisPrompt(propertyData);
    expect(msgs).toHaveLength(2);
    expect(msgs[0].role).toBe('system');
    expect(msgs[1].role).toBe('user');
  });

  it('should include property data in user message', () => {
    const msgs = getPropertySwotAnalysisPrompt(propertyData);
    expect(msgs[1].content).toContain('PROPERTY DATA:');
    expect(msgs[1].content).toContain('Single Family');
  });

  it('should emphasize honesty and no fabrication in system message', () => {
    const msgs = getPropertySwotAnalysisPrompt(propertyData);
    const sys = msgs[0].content.toLowerCase();
    expect(sys).toContain('honest');
    expect(sys).toContain('never fabricate');
  });

  it('should include instructions when provided', () => {
    const msgs = getPropertySwotAnalysisPrompt(
      propertyData,
      'Focus more on location advantages',
    );
    expect(msgs[1].content).toContain('USER INSTRUCTIONS FOR REGENERATION:');
    expect(msgs[1].content).toContain('Focus more on location advantages');
  });

  it('should include existing SWOT data when provided', () => {
    const existingData = {
      strengths: ['Good location'],
      weaknesses: ['Old roof'],
      opportunities: ['Renovation'],
      threats: ['Flood zone'],
    };
    const msgs = getPropertySwotAnalysisPrompt(
      propertyData,
      undefined,
      existingData,
    );
    expect(msgs[1].content).toContain('PREVIOUS SWOT ANALYSIS');
    expect(msgs[1].content).toContain('Good location');
    expect(msgs[1].content).toContain('Old roof');
  });

  it('should include both instructions and existing data when provided', () => {
    const existingData = {
      strengths: ['Good view'],
      weaknesses: ['Small lot'],
      opportunities: ['Upzoning'],
      threats: ['Market downturn'],
    };
    const msgs = getPropertySwotAnalysisPrompt(
      propertyData,
      'Be more specific about threats',
      existingData,
    );
    expect(msgs[1].content).toContain('PREVIOUS SWOT ANALYSIS');
    expect(msgs[1].content).toContain('Good view');
    expect(msgs[1].content).toContain('USER INSTRUCTIONS FOR REGENERATION:');
    expect(msgs[1].content).toContain('Be more specific about threats');
  });

  it('should NOT include instructions section when not provided', () => {
    const msgs = getPropertySwotAnalysisPrompt(propertyData);
    expect(msgs[1].content).not.toContain('USER INSTRUCTIONS');
    expect(msgs[1].content).not.toContain('PREVIOUS SWOT ANALYSIS');
  });

  it('should specify JSON output format with all 4 SWOT arrays', () => {
    const msgs = getPropertySwotAnalysisPrompt(propertyData);
    const sys = msgs[0].content;
    expect(sys).toContain('"strengths"');
    expect(sys).toContain('"weaknesses"');
    expect(sys).toContain('"opportunities"');
    expect(sys).toContain('"threats"');
  });
});
