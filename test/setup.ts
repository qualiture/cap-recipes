module.exports = async () => {
    // Perform any global setup needed before tests run
    process.env.CDS_TYPESCRIPT = 'true';
    
    console.log('Global setup for tests completed.');
};
