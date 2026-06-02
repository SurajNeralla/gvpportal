import { createFileRoute } from '@tanstack/react-router'
import { DashboardShell } from '@/components/DashboardShell'
import { useState, useEffect } from 'react'
import { getSession } from '@/lib/mock'
import { getAlumniDirectory, getAlumniExperiences, postAlumniExperience } from '@/lib/api'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { toast } from 'sonner'
import { Briefcase, Building2 } from 'lucide-react'

export const Route = createFileRoute('/alumni')({
  component: AlumniRoute,
})

function AlumniRoute() {
  const session = getSession()
  const [activeTab, setActiveTab] = useState('experiences')
  const [experiences, setExperiences] = useState<any[]>([])
  const [directory, setDirectory] = useState<any[]>([])
  
  const [open, setOpen] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [jobRole, setJobRole] = useState('')
  const [content, setContent] = useState('')
  const [tips, setTips] = useState('')

  useEffect(() => {
    if (activeTab === 'experiences') {
      getAlumniExperiences().then(setExperiences).catch(e => toast.error(String(e)))
    } else {
      getAlumniDirectory().then(setDirectory).catch(e => toast.error(String(e)))
    }
  }, [activeTab])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await postAlumniExperience({
        company_name: companyName,
        job_role: jobRole,
        experience_content: content,
        tips
      })
      toast.success("Experience shared successfully!")
      setOpen(false)
      getAlumniExperiences().then(setExperiences)
      setCompanyName(''); setJobRole(''); setContent(''); setTips('')
    } catch (err) {
      toast.error(String(err))
    }
  }

  const canShare = session?.role === 'student' && session?.is_alumni === true;

  return (
    <DashboardShell title="Alumni Network" subtitle="Connect and learn from past graduates">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between mb-6">
          <TabsList>
            <TabsTrigger value="experiences">Interview Experiences</TabsTrigger>
            <TabsTrigger value="directory">Alumni Directory</TabsTrigger>
          </TabsList>
          {canShare && activeTab === 'experiences' && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>Share Experience</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Share Interview Experience</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                  <div>
                    <label className="text-sm font-medium">Company Name</label>
                    <Input required value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="e.g. Google" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Job Role</label>
                    <Input required value={jobRole} onChange={e => setJobRole(e.target.value)} placeholder="e.g. Software Engineer" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Experience Details</label>
                    <Textarea required value={content} onChange={e => setContent(e.target.value)} placeholder="Describe the interview rounds..." className="h-32" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Tips for Juniors</label>
                    <Textarea value={tips} onChange={e => setTips(e.target.value)} placeholder="Any advice to crack it?" />
                  </div>
                  <Button type="submit" className="w-full">Submit</Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <TabsContent value="experiences" className="space-y-4">
          {experiences.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No experiences shared yet.</div>
          ) : (
            experiences.map(exp => (
              <Card key={exp.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl text-primary">{exp.company_name}</CardTitle>
                      <div className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-4">
                        <span className="flex items-center gap-1"><Briefcase className="w-4 h-4" /> {exp.job_role}</span>
                        <span>By: {exp.alumni_name}</span>
                        <span>{new Date(exp.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-2">Experience</h4>
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{exp.experience_content}</p>
                  </div>
                  {exp.tips && (
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h4 className="font-semibold text-sm text-primary uppercase tracking-wider mb-2">Tips</h4>
                      <p className="text-sm whitespace-pre-wrap">{exp.tips}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="directory">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {directory.length === 0 ? (
              <div className="col-span-full text-center py-12 text-muted-foreground">No alumni found.</div>
            ) : (
              directory.map(alumni => {
                const initials = (alumni.name || "?").split(" ").map((p:string) => p[0]).slice(0,2).join("");
                return (
                  <Card key={alumni.id} className="overflow-hidden">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                          <AvatarFallback className="bg-primary/10 text-primary text-xl uppercase">{initials}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold text-lg">{alumni.name}</div>
                          <div className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                            <Building2 className="w-4 h-4" /> {alumni.department || 'Unknown Department'}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        </TabsContent>
      </Tabs>
    </DashboardShell>
  )
}
