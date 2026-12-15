export const documents=[
['Time off policy',[
'Annual leave. Full-time employees receive 24 paid vacation days per calendar year. New hires receive a prorated allowance based on their start date.',
'Leave carryover. Employees can carry forward up to 5 unused vacation days. Carried days expire on 31 March of the following year.',
'Requesting leave. Submit vacation requests in PeopleHub at least 7 calendar days in advance. Your manager approves the request.',
'Sick leave. Employees receive 10 paid sick days per year. Notify your manager before the start of your shift.']],
['Travel and expenses',[
'Hotel limits. The domestic lodging cap is ₹6,000 per night including taxes. Higher rates require written approval from Finance before booking.',
'Expense claims. Submit travel receipts in SpendDesk within 30 days of returning from a trip. Finance reviews claims within 5 working days.',
'Flight booking. Book economy class for domestic flights through the travel portal at least 14 days before departure.',
'Meal allowance. Employees may claim up to ₹1,200 per day for meals during domestic business trips. Alcohol is excluded.']],
['Hybrid work guide',[
'Office attendance. Hybrid employees work on site every Tuesday and Thursday. Teams may agree on additional office days.',
'Home office equipment. Employees can claim up to ₹15,000 for a desk, chair or monitor once every two years. Obtain manager approval before purchase.',
'Core hours. Remote employees must be available between 11 AM and 3 PM IST on working days.',
'Internet reimbursement. Remote staff can claim up to ₹900 per month for home broadband with a paid invoice.']],
['Learning benefits',[
'Training budget. Each employee has ₹25,000 per financial year for job-related courses and workshops. Unused funds do not roll over.',
'Certification exams. The company covers one exam attempt per certification after written approval from the department lead.',
'Study leave. Employees can take 2 paid study days per year for approved professional examinations.',
'Conference attendance. Submit a conference proposal with the agenda and estimated costs to your department head at least 21 days before the event.']],
['IT service handbook',[
'Lost laptop. Report a missing company laptop to the IT service desk immediately by calling extension 4400. Include the asset tag when available.',
'Equipment replacement. Standard laptops are eligible for replacement after 4 years. IT checks the device before issuing a replacement.',
'Support hours. The IT help desk is available Monday through Friday from 8 AM to 8 PM IST.',
'Software requests. Request new software in the service portal with a business justification. The application owner approves license requests.']],
['New hire checklist',[
'First day. New employees meet their onboarding buddy at reception at 9 AM. Bring a photo identification document.',
'Payroll setup. Enter bank details in PeopleHub by the 10th of the joining month to receive the first salary on schedule.',
'Orientation. Complete the introductory training modules by the end of your first week.',
'Probation review. Managers schedule a performance review after 90 days of employment.']]
].map(([name,parts],i)=>({name,id:'demo'+i,sample:true,pages:parts.map((text,j)=>({loc:'Section '+(j+1),text}))}))
export const examples=['How many vacation days can I carry over?','What is the domestic hotel limit?','When do I need to work from the office?','How much can I spend on training?']
export const cases=[
'How many paid vacation days do I get each year?',examples[0],'Where should I request time off?','How many sick days are paid?',
examples[1],'When must I submit travel receipts?','How early should I book a domestic flight?','What can I spend on meals on a business trip?',
examples[2],'Can I get a new desk or monitor for home?','What are the remote core hours?','Can I get money back for broadband?',
examples[3],'Will my certification exam be covered?','How many study days are available?','When should I submit my conference proposal?',
'I lost my laptop. Who should I call?','When is a laptop eligible for replacement?','What time does IT support close?','How do I get a software license?',
'Where do I meet my buddy on day one?','When should I enter my bank details?','When is orientation due?','When is the probation review?'
].map((q,i)=>[q,'demo'+Math.floor(i/4)+'-'+(i%4)+'-0']).concat(['What is the cafeteria menu?','What is the parking fee?','What are our quarterly earnings?','Does the company offer pet insurance?','Who is the chief executive?','Where is the Singapore warehouse?'].map(q=>[q,null]))

